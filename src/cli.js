'use strict';
// Command line interface: node bin/cli.js <command>.
const fs = require('node:fs');
const path = require('node:path');
const { HelpRequest, UsageError, parseArgs } = require('./args');
const { CPK_MIN_DEFAULT, findCapability, lines: capabilityLines, loadCapability, merge } = require('./capability');
const { hasGap, plan, planCsv, planMd, planText } = require('./csa');
const { InputError, ValueError } = require('./errors');
const { RISKS, load } = require('./inputs');
const { buildPack, verifyPack } = require('./pack');
const { dumps } = require('./pyfmt');
const { writeProtocols } = require('./protocol');
const { loadRiskTable, successRunN } = require('./samplesize');
const { buildMatrix, findingLine, findings: runChecks, hasError, matrixCsv, matrixMd, matrixText } = require('./trace');

const DISCLAIMER = 'Output is a draft. A qualified person must review it. It does not make a process validated or compliant.';
const SAMPLES = path.resolve(__dirname, '..', 'samples');
const SAMPLE_FILES = ['requirements', 'limits', 'tests', 'results'];

const FORMAT = { flag: '--format', dest: 'format', choices: ['text', 'json'], default: 'text', help: 'output format' };
const CAPABILITY = [
  { flag: '--capability', dest: 'capability', metavar: 'FILE.json', help: 'capability file (schema vkit-capability/1)' },
  { flag: '--cpk-min', dest: 'cpkMin', type: 'float', default: CPK_MIN_DEFAULT, metavar: 'X', help: 'minimum cpk (default 1.33)' },
];
const fileOption = (kind) => ({ flag: `--${kind}`, dest: kind, required: true, metavar: 'FILE' });
const RISK_TABLE = { flag: '--risk-table', dest: 'riskTable', metavar: 'FILE', help: 'JSON risk table (default: example defaults)' };
const DATE = { flag: '--date', dest: 'date', type: 'date', metavar: 'YYYY-MM-DD', help: 'date (default: UNDATED)' };
const OUT_DIR = { flag: '--out', dest: 'out', required: true, metavar: 'DIR' };
const FOUR = ['requirements', 'tests', 'results', 'limits'].map(fileOption);

// Each command: help text, option spec, handler. The order is the order of the help text.
const COMMANDS = {
  samplesize: {
    help: 'success-run sample size',
    options: [
      { flag: '--confidence', dest: 'confidence', type: 'float', metavar: 'C', help: 'confidence C in (0,1)' },
      { flag: '--reliability', dest: 'reliability', type: 'float', metavar: 'R', help: 'reliability R in (0,1)' },
      { flag: '--risk', dest: 'risk', choices: RISKS, help: 'look up C and R in the risk table' },
      RISK_TABLE,
      { flag: '--failures', dest: 'failures', type: 'int', default: 0, metavar: 'c', help: 'allowed failures c (default 0)' },
      FORMAT,
    ],
    run: cmdSamplesize,
  },
  protocol: {
    help: 'write IQ/OQ/PQ protocol drafts',
    options: [fileOption('requirements'), fileOption('limits'), fileOption('tests'),
      { flag: '--stage', dest: 'stage', choices: ['IQ', 'OQ', 'PQ', 'ALL'], required: true },
      { ...OUT_DIR }, DATE, ...CAPABILITY],
    run: cmdProtocol,
  },
  trace: {
    help: 'print or write the trace matrix and findings',
    options: [...FOUR, { flag: '--out', dest: 'out', metavar: 'FILE.csv|FILE.md' }, RISK_TABLE, FORMAT, ...CAPABILITY],
    run: (args, io) => cmdTrace(args, io, false),
  },
  check: {
    help: 'print only the findings',
    options: [...FOUR, RISK_TABLE, FORMAT, ...CAPABILITY],
    run: (args, io) => cmdTrace(args, io, true),
  },
  pack: {
    help: 'build the evidence pack',
    options: [fileOption('requirements'), fileOption('limits'), fileOption('tests'), fileOption('results'),
      { ...OUT_DIR }, DATE, RISK_TABLE, ...CAPABILITY,
      { flag: '--csa', dest: 'csa', bool: true, help: 'add csa-plan.csv to the pack' }],
    run: cmdPack,
  },
  'capability-import': {
    help: 'check a capability file against limits.csv',
    positionals: [{ dest: 'capabilityFile', metavar: 'FILE.json' }],
    options: [fileOption('limits'), CAPABILITY[1], FORMAT],
    run: cmdCapabilityImport,
  },
  'csa-plan': {
    help: 'draft a risk-based CSA test plan',
    options: [fileOption('requirements'), fileOption('tests'), { flag: '--out', dest: 'out', metavar: 'FILE.csv|FILE.md' }, FORMAT],
    run: cmdCsaPlan,
  },
  'verify-pack': {
    help: 'check every hash in MANIFEST.sha256',
    positionals: [{ dest: 'dir', metavar: 'DIR' }],
    options: [],
    run: cmdVerify,
  },
  'sample-data': {
    help: 'write the synthetic data set',
    options: [{ ...OUT_DIR }],
    run: cmdSample,
  },
  demo: {
    help: 'run the demo on the sample data (writes demo_out/)',
    options: [{ flag: '--extended', dest: 'extended', bool: true, help: 'also run the capability, CSA, and extended pack steps' }],
    run: (args, io) => require('./demo').runDemo(args, io, main),
  },
};

const paths = (args, kinds = ['requirements', 'limits', 'tests', 'results']) => Object.fromEntries(kinds.map((k) => [k, args[k]]));

function printFindings(io, list, format) {
  if (format === 'json') {
    io.out(dumps(list));
  } else {
    for (const finding of list) io.print(findingLine(finding));
    if (list.length === 0) io.print('No findings.');
  }
}

function writeTable(file, csvText, mdText) {
  const ext = path.extname(file).toLowerCase();
  if (ext !== '.csv' && ext !== '.md') throw new InputError('--out must end in .csv or .md');
  fs.writeFileSync(file, ext === '.csv' ? csvText() : mdText());
}

function cmdSamplesize(args, io) {
  if (args.risk && (args.confidence !== undefined || args.reliability !== undefined)) {
    throw new InputError('give --risk or --confidence/--reliability, not both');
  }
  let confidence;
  let reliability;
  if (args.risk) {
    const level = loadRiskTable(args.riskTable)[args.risk];
    confidence = Number(level.confidence);
    reliability = Number(level.reliability);
  } else if (args.confidence === undefined || args.reliability === undefined) {
    throw new InputError('give --confidence and --reliability, or --risk');
  } else {
    ({ confidence, reliability } = args);
  }
  const n = successRunN(confidence, reliability, args.failures);
  if (args.format === 'json') {
    const result = { confidence, reliability, failures: args.failures, n };
    if (args.risk) result.risk = args.risk;
    io.out(dumps(result));
  } else {
    io.print(n);
  }
  return 0;
}

function cmdProtocol(args, io) {
  const data = load(paths(args, ['requirements', 'limits', 'tests']));
  const items = args.capability ? loadCapability(args.capability) : null;
  for (const file of writeProtocols(data, args.stage, args.out, args.date, items, args.cpkMin)) io.print(`wrote ${file}`);
  return 0;
}

function cmdTrace(args, io, findingsOnly) {
  const data = load(paths(args));
  let list = runChecks(data, loadRiskTable(args.riskTable));
  if (args.capability) list = merge(list, findCapability(loadCapability(args.capability), data, args.cpkMin));
  if (findingsOnly) {
    printFindings(io, list, args.format);
    return hasError(list) ? 1 : 0;
  }
  const rows = buildMatrix(data);
  if (args.out) {
    writeTable(args.out, () => matrixCsv(rows), () => matrixMd(rows));
    if (args.format === 'text') io.print(`wrote ${args.out}`);
    printFindings(io, list, args.format);
  } else if (args.format === 'json') {
    io.out(dumps({ findings: list, matrix: rows }));
  } else {
    io.print(matrixText(rows));
    io.print('');
    printFindings(io, list, 'text');
  }
  return hasError(list) ? 1 : 0;
}

function cmdPack(args, io) {
  const riskTable = loadRiskTable(args.riskTable);
  const { findings, count } = buildPack(paths(args), args.out,
    { date: args.date, riskTable, capability: args.capability, cpkMin: args.cpkMin, csa: Boolean(args.csa) });
  io.print(`wrote ${args.out} (${count} files)`);
  printFindings(io, findings, 'text');
  return hasError(findings) ? 1 : 0;
}

function cmdCapabilityImport(args, io) {
  const data = load({ limits: args.limits });
  const items = loadCapability(args.capabilityFile);
  const list = findCapability(items, data, args.cpkMin);
  if (args.format === 'json') {
    io.out(dumps({ characteristics: items, findings: list }));
  } else {
    io.print(capabilityLines(items).join('\n'));
    io.print('');
    printFindings(io, list, 'text');
  }
  return hasError(list) ? 1 : 0;
}

function cmdCsaPlan(args, io) {
  const rows = plan(load(paths(args, ['requirements', 'tests'])));
  if (args.out) {
    writeTable(args.out, () => planCsv(rows), () => planMd(rows));
    if (args.format === 'text') io.print(`wrote ${args.out}`);
  }
  if (args.format === 'json') io.out(dumps(rows));
  else if (!args.out) io.print(planText(rows));
  return hasGap(rows) ? 1 : 0;
}

function cmdVerify(args, io) {
  const problems = verifyPack(args.dir);
  for (const problem of problems) io.print(problem);
  io.print(problems.length > 0 ? 'FAIL' : 'OK: every hash matches');
  return problems.length > 0 ? 1 : 0;
}

function cmdSample(args, io) {
  fs.mkdirSync(args.out, { recursive: true });
  for (const kind of SAMPLE_FILES) {
    const file = path.join(args.out, `${kind}.csv`);
    fs.copyFileSync(path.join(SAMPLES, `${kind}.csv`), file);
    io.print(`wrote ${file}`);
  }
  return 0;
}

function helpText(name) {
  const spec = COMMANDS[name];
  const lines = [`usage: vkit ${name} [options]`, '', spec.help + '. ' + DISCLAIMER, '', 'options:'];
  for (const p of spec.positionals || []) lines.push(`  ${p.metavar}`);
  for (const o of spec.options) {
    lines.push(`  ${o.flag}${o.bool ? '' : ' ' + (o.metavar || o.dest.toUpperCase())}  ${o.help || ''}`.trimEnd());
  }
  return lines.join('\n');
}

function topHelp() {
  return ['usage: vkit <command> [options]', '', 'Validation file checks and drafts. ' + DISCLAIMER, '', 'commands:',
    ...Object.entries(COMMANDS).map(([name, spec]) => `  ${name.padEnd(18)}${spec.help}`)].join('\n');
}

// Run one command. io is {out(text), print(text), err(text)}. Return the exit code.
function main(argv, io) {
  const fail = (message, usage) => {
    io.err(`usage: ${usage}\nvkit: error: ${message}\n`);
    return 2;
  };
  if (argv.length === 0) return fail('the following arguments are required: command', 'vkit <command> [options]');
  if (argv[0] === '-h' || argv[0] === '--help') {
    io.print(topHelp());
    return 0;
  }
  const name = argv[0];
  if (!Object.hasOwn(COMMANDS, name)) return fail(`argument command: invalid choice: '${name}'`, 'vkit <command> [options]');
  let args;
  try {
    args = parseArgs(COMMANDS[name], argv.slice(1));
  } catch (error) {
    if (error instanceof HelpRequest) {
      io.print(helpText(name));
      return 0;
    }
    if (error instanceof UsageError) return fail(error.message, `vkit ${name} [options]`);
    throw error;
  }
  try {
    return COMMANDS[name].run(args, io);
  } catch (error) {
    if (error instanceof InputError || error instanceof ValueError) {
      io.err(`error: ${error.message}\n`);
      return 2;
    }
    throw error;
  }
}

function stdio() {
  return {
    out: (text) => process.stdout.write(text),
    print: (text) => process.stdout.write(`${text}\n`),
    err: (text) => process.stderr.write(text),
  };
}

module.exports = { main, stdio };
