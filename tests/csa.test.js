'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { tempDir, run } = require('./helpers');
const { load } = require('../src/inputs');
const { plan, COLUMNS } = require('../src/csa');

const REQ_HEAD = 'req_id,text,risk,stage,source,csa_impact,vendor_evidence\n';
const TEST_HEAD = 'test_id,req_ids,stage,method,param_id,samples_planned,steps\n';

// reqs: [req_id, risk, csa_impact, vendor_evidence]. tests: [test_id, req_ids, method].
function make(reqs, tests) {
  const dir = tempDir();
  const files = {
    requirements: REQ_HEAD + reqs.map(([id, risk, impact, vendor]) => `${id},Text ${id},${risk},OQ,URS,${impact},${vendor}\n`).join(''),
    tests: TEST_HEAD + tests.map(([id, req, method]) => `${id},${req},OQ,${method},,1,Do it|Record\n`).join(''),
  };
  const paths = {};
  for (const [kind, text] of Object.entries(files)) {
    paths[kind] = path.join(dir, `${kind}.csv`);
    fs.writeFileSync(paths[kind], text);
  }
  return paths;
}

const rowsFor = (reqs, tests) => Object.fromEntries(plan(load(make(reqs, tests))).map((r) => [r.req_id, r]));
const csaArgs = (p) => ['csa-plan', '--requirements', p.requirements, '--tests', p.tests];

test('rule 1: impact is the column value or derived from risk', () => {
  const rows = rowsFor([['R1', 'high', '', ''], ['R2', 'medium', '', ''], ['R3', 'low', 'high', '']], [['T1', 'R1;R2;R3', 'scripted']]);
  assert.deepEqual(['R1', 'R2', 'R3'].map((r) => rows[r].csa_impact), ['high', 'not-high', 'high']);
});

test('rule 2: approach follows impact, risk, and vendor evidence', () => {
  const rows = rowsFor([['R1', 'high', '', ''], ['R2', 'medium', '', ''], ['R3', 'low', '', ''], ['R4', 'medium', '', 'yes'],
    ['R5', 'high', 'high', 'yes']], [['T1', 'R1;R2;R3;R4;R5', 'scripted']]);
  assert.deepEqual(['R1', 'R2', 'R3', 'R4', 'R5'].map((r) => rows[r].approach),
    ['scripted', 'limited-scripted', 'unscripted', 'vendor-record', 'scripted']);
});

test('rule 3: record level is fixed text for each approach', () => {
  const rows = rowsFor([['R1', 'high', '', ''], ['R2', 'medium', '', ''], ['R3', 'low', '', ''], ['R4', 'low', '', 'yes']],
    [['T1', 'R1;R2;R3;R4', 'scripted']]);
  assert.equal(rows.R1.record_level, 'steps, expected result, actual result, pass or fail, tester, date');
  assert.equal(rows.R2.record_level, 'objective evidence and a pass or fail statement');
  assert.equal(rows.R3.record_level, 'what was tested, issues found, conclusion, tester, date');
  assert.equal(rows.R4.record_level, 'assessment of the vendor record, reference, conclusion');
});

test('rule 4: gaps NO_TEST, UNDER_TESTED, JUSTIFY, joined and sorted, or OK', () => {
  assert.equal(rowsFor([['R1', 'high', '', '']], [['T1', 'R1', 'scripted']]).R1.gap, 'OK');
  assert.equal(rowsFor([['R1', 'low', '', '']], [['T1', 'R9', 'scripted']]).R1.gap, 'NO_TEST');
  assert.equal(rowsFor([['R1', 'high', '', '']], [['T1', 'R1', 'unscripted']]).R1.gap, 'UNDER_TESTED');
  const rows = rowsFor([['R1', 'high', 'not-high', ''], ['R2', 'high', 'high', '']], [['T1', 'R1', 'scripted']]);
  assert.equal(rows.R1.gap, 'JUSTIFY');
  assert.equal(rows.R2.gap, 'NO_TEST;UNDER_TESTED');
});

test('csa-plan exit codes: 0 without a blocking gap, 1 with one, 2 for a bad value', () => {
  assert.equal(run(...csaArgs(make([['R1', 'high', '', '']], [['T1', 'R1', 'scripted']]))).code, 0);
  assert.equal(run(...csaArgs(make([['R1', 'high', 'not-high', '']], [['T1', 'R1', 'unscripted']]))).code, 0);
  assert.equal(run(...csaArgs(make([['R1', 'high', '', '']], [['T1', 'R1', 'unscripted']]))).code, 1);
  const weird = run(...csaArgs(make([['R1', 'high', 'maybe', '']], [['T1', 'R1', 'scripted']])));
  assert.equal(weird.code, 2);
  assert.match(weird.err, /csa_impact/);
  assert.equal(run(...csaArgs(make([['R1', 'high', '', 'perhaps']], [['T1', 'R1', 'scripted']]))).code, 2);
});

test('rows are in natural req_id order, JSON keys are sorted, and a bad --out extension gives exit 2', () => {
  const paths = make([['R10', 'low', '', ''], ['R2', 'low', '', ''], ['R1', 'high', '', '']], [['T1', 'R1;R2;R10', 'scripted']]);
  const first = run(...csaArgs(paths), '--format', 'json');
  assert.deepEqual(run(...csaArgs(paths), '--format', 'json'), first);
  const rows = JSON.parse(first.out);
  assert.deepEqual(rows.map((r) => r.req_id), ['R1', 'R2', 'R10']);
  assert.deepEqual(Object.keys(rows[0]), [...COLUMNS].sort());
  const dir = tempDir();
  assert.equal(run(...csaArgs(paths), '--out', path.join(dir, 'p.txt')).code, 2);
  run(...csaArgs(paths), '--out', path.join(dir, 'p.csv'));
  assert.equal(fs.readFileSync(path.join(dir, 'p.csv'), 'utf-8').split('\n')[0], COLUMNS.join(','));
});
