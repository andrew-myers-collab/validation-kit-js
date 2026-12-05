'use strict';
// One-command demo: node bin/cli.js demo. Builds demo_out/ from samples/. No network.
const path = require('node:path');
const { findCapability, loadCapability } = require('./capability');
const { hasGap, plan } = require('./csa');
const { firstBy, load } = require('./inputs');
const { buildPack, verifyPack } = require('./pack');
const { writeProtocols } = require('./protocol');
const { successRunN } = require('./samplesize');
const { buildMatrix, findingLine, findings: runChecks, statusCounts } = require('./trace');

const ROOT = path.resolve(__dirname, '..');
const SAMPLES = path.join(ROOT, 'samples');
const OUT = path.join(ROOT, 'demo_out');
const DATE = '2026-01-31';

function packState(dir) {
  const problems = verifyPack(dir);
  return problems.length === 0 ? 'MANIFEST.sha256 verified' : `MANIFEST.sha256 FAILED: ${problems.join(', ')}`;
}

// Extra demo lines. They run only with --extended.
function extended(paths, data, io) {
  const capPath = path.join(SAMPLES, 'capability.json');
  const items = loadCapability(capPath);
  const capFindings = findCapability(items, data);
  io.print(`Capability: ${items.length} characteristics, ${capFindings.length} findings`);
  for (const finding of capFindings) io.print(`  ${findingLine(finding)}`);
  const rows = plan(load({ requirements: path.join(SAMPLES, 'requirements_csa.csv'), tests: paths.tests }));
  const gaps = rows.filter((r) => r.gap !== 'OK').map((r) => `${r.req_id} ${r.gap}`);
  io.print(`CSA plan: ${rows.length} requirements, gaps: ${gaps.join(', ') || 'none'} `
    + `(csa-plan exit code would be ${hasGap(rows) ? 1 : 0})`);
  const { count } = buildPack(paths, path.join(OUT, 'pack_extended'), { date: DATE, capability: capPath, csa: true });
  io.print(`Extended pack: demo_out/pack_extended (${count} files, ${packState(path.join(OUT, 'pack_extended'))})`);
}

// Print the summary lines. The demo exits 0 by design. It prints the exit code of the check command.
function runDemo(args, io, main) {
  const paths = Object.fromEntries(['requirements', 'limits', 'tests', 'results']
    .map((kind) => [kind, path.join(SAMPLES, `${kind}.csv`)]));
  const data = load(paths);
  const rows = buildMatrix(data);
  const list = runChecks(data);
  const counts = statusCounts(rows);

  io.print(`Sample size (C=0.95, R=0.95, c=0): ${successRunN(0.95, 0.95, 0)}`);
  io.print(`Requirements: ${firstBy(data.requirements, 'req_id').size}  Tests: ${firstBy(data.tests, 'test_id').size}  `
    + Object.entries(counts).map(([status, count]) => `${status}: ${count}`).join('  '));
  const errors = list.filter((f) => f.severity === 'ERROR').length;
  io.print(`Findings: ${errors} ERROR, ${list.length - errors} WARN`);
  for (const finding of list) io.print(`  ${findingLine(finding)}`);

  const quiet = { out() {}, print() {}, err() {} };
  const checkArgs = ['check', ...Object.entries(paths).flatMap(([kind, file]) => [`--${kind}`, file])];
  io.print(`vkit check exit code: ${main(checkArgs, quiet)} (1 = ERROR findings found)`);

  writeProtocols(data, 'ALL', path.join(OUT, 'protocols'), DATE);
  const { count } = buildPack(paths, path.join(OUT, 'pack'), { date: DATE });
  io.print(`Evidence pack: demo_out/pack (${count} files, ${packState(path.join(OUT, 'pack'))})`);
  if (args.extended) extended(paths, data, io);
  return 0;
}

module.exports = { runDemo };
