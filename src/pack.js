'use strict';
// Evidence pack with a SHA-256 manifest (rule 9).
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { CPK_MIN_DEFAULT, findCapability, loadCapability, merge } = require('./capability');
const { plan, planCsv } = require('./csa');
const { InputError } = require('./errors');
const { KINDS, firstBy, load } = require('./inputs');
const { writeProtocols } = require('./protocol');
const { DEFAULT_RISK_TABLE, successRunN, toFloat } = require('./samplesize');
const { STATUSES, buildMatrix, findingLine, findings: runChecks, matrixCsv, matrixMd, statusCounts } = require('./trace');
const { cmp, num, dumps } = require('./pyfmt');

const MANIFEST = 'MANIFEST.sha256';

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

// All files below root as sorted POSIX paths, without the manifest.
function listFiles(root) {
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else found.push(path.relative(root, full).split(path.sep).join('/'));
    }
  };
  walk(root);
  return found.filter((rel) => rel !== MANIFEST).sort(cmp);
}

// Replace an old pack, but never delete a folder that is not a pack.
function prepare(outDir) {
  if (fs.existsSync(outDir) && fs.statSync(outDir).isDirectory() && fs.readdirSync(outDir).length > 0) {
    if (!fs.existsSync(path.join(outDir, MANIFEST))) {
      throw new InputError(`${outDir}: folder is not empty and is not an evidence pack`);
    }
    fs.rmSync(outDir, { recursive: true });
  }
  fs.mkdirSync(outDir, { recursive: true });
}

// Build the pack from input paths (an object kind -> path). Return {findings, count}.
// capability is the path of a capability JSON file. csa adds csa-plan.csv.
function buildPack(paths, outDir, { date = null, riskTable = null, capability = null, cpkMin = CPK_MIN_DEFAULT, csa = false } = {}) {
  const data = load(paths);
  const capItems = capability ? loadCapability(capability) : null;
  const csaRows = csa ? plan(data) : null; // read all optional input before the old pack goes
  prepare(outDir);
  for (const kind of KINDS) {
    fs.mkdirSync(path.join(outDir, 'inputs'), { recursive: true });
    fs.copyFileSync(paths[kind], path.join(outDir, 'inputs', `${kind}.csv`));
  }
  writeProtocols(data, 'ALL', path.join(outDir, 'protocols'), date, capItems, cpkMin);
  const rows = buildMatrix(data);
  let found = runChecks(data, riskTable || DEFAULT_RISK_TABLE);
  if (capItems !== null) {
    fs.copyFileSync(capability, path.join(outDir, 'inputs', 'capability.json'));
    found = merge(found, findCapability(capItems, data, cpkMin));
  }
  if (csaRows !== null) write(path.join(outDir, 'csa-plan.csv'), planCsv(csaRows));
  write(path.join(outDir, 'trace-matrix.csv'), matrixCsv(rows));
  write(path.join(outDir, 'trace-matrix.md'), matrixMd(rows));
  write(path.join(outDir, 'findings.json'), dumps(found));
  const table = riskTable || DEFAULT_RISK_TABLE;
  const sizes = {};
  for (const [level, v] of Object.entries(table)) {
    const confidence = toFloat(v.confidence);
    const reliability = toFloat(v.reliability);
    sizes[level] = { confidence, reliability, failures: 0, n: successRunN(confidence, reliability) };
  }
  write(path.join(outDir, 'sample-sizes.json'), dumps(sizes));
  write(path.join(outDir, 'SUMMARY.md'), summary(data, rows, found, date, capItems, cpkMin));
  const files = listFiles(outDir);
  write(path.join(outDir, MANIFEST), files.map((rel) => `${sha256(path.join(outDir, ...rel.split('/')))}  ${rel}\n`).join(''));
  return { findings: found, count: files.length + 1 };
}

function summary(data, rows, found, date = null, capability = null, cpkMin = CPK_MIN_DEFAULT) {
  const counts = statusCounts(rows);
  const out = ['# Evidence pack summary', '', `Date: ${date || 'UNDATED'}`, '',
    `Requirements: ${firstBy(data.requirements, 'req_id').size}  Tests: ${firstBy(data.tests, 'test_id').size}`, '',
    '## Trace status', '', '| Status | Count |', '|---|---|'];
  out.push(...STATUSES.map((s) => `| ${s} | ${counts[s]} |`));
  out.push('', '## Findings by severity', '', '| Severity | Count |', '|---|---|');
  out.push(...['ERROR', 'WARN'].map((sev) => `| ${sev} | ${found.filter((f) => f.severity === sev).length} |`));
  if (capability !== null) {
    out.push('', '## Capability', '', `Minimum cpk: ${num(cpkMin)}`, '',
      '| Param | n | Cpk | Below minimum |', '|---|---|---|---|');
    const sorted = [...capability].sort((a, b) => cmp(a.param_id, b.param_id));
    out.push(...sorted.map((c) => `| ${c.param_id} | ${c.n} | ${num(c.cpk)} | ${c.cpk < cpkMin ? 'yes' : 'no'} |`));
  }
  out.push('', '## Findings', '', ...(found.length > 0 ? found.map((f) => `- ${findingLine(f)}`) : ['- None.']));
  out.push('', 'This pack does not make a process validated or compliant. It checks file consistency and '
    + 'calculates numbers. A qualified person must review all output.', '');
  return out.join('\n');
}

// Return a list of problems: changed, missing, or unlisted files. An empty list means OK.
function verifyPack(packDir) {
  const manifest = path.join(packDir, MANIFEST);
  let text;
  try {
    text = fs.readFileSync(manifest, 'utf-8');
  } catch (error) {
    throw new InputError(`${manifest}: cannot read manifest: ${error.message}`);
  }
  const entries = text.replace(/\r\n?/g, '\n').split('\n').filter((line) => line.trim() !== '').map((line) => {
    const at = line.indexOf('  ');
    if (at < 0) throw new InputError(`${manifest}: bad manifest line`);
    return [line.slice(0, at), line.slice(at + 2)];
  });
  const problems = [];
  const listed = new Set();
  for (const [digest, rel] of entries) {
    listed.add(rel);
    const file = path.join(packDir, ...rel.split('/'));
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) problems.push(`missing: ${rel}`);
    else if (sha256(file) !== digest) problems.push(`changed: ${rel}`);
  }
  for (const rel of listFiles(packDir)) if (!listed.has(rel)) problems.push(`not in manifest: ${rel}`);
  return problems;
}

module.exports = { buildPack, verifyPack };
