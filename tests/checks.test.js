'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { CLEAN, tempDir, writeSet, run, fileArgs, loadData, sampleFiles } = require('./helpers');
const { findings, buildMatrix } = require('../src/trace');

const sample = () => findings(loadData(sampleFiles()));
const subjects = (list, id) => list.filter((f) => f.id === id).map((f) => f.subject);
const withSet = (changes) => findings(loadData(writeSet(tempDir(), changes)));

test('clean set has no findings and exit code 0', () => {
  const paths = writeSet(tempDir());
  assert.deepEqual(findings(loadData(paths)), []);
  const result = run('check', ...fileArgs(paths));
  assert.equal(result.code, 0);
  assert.equal(result.out, 'No findings.\n');
});

test('VK001 fires for a requirement without a test and not for a tested one', () => {
  assert.deepEqual(subjects(sample(), 'VK001'), ['REQ-009']);
  assert.deepEqual(subjects(withSet({}), 'VK001'), []);
});

test('VK002 fires for an unknown req_id and for a test with no req_id', () => {
  assert.deepEqual(subjects(sample(), 'VK002'), ['TC-011']);
  const list = withSet({ tests: CLEAN.tests + 'TC-003,,OQ,scripted,,1,Do it\n' });
  assert.equal(list.find((f) => f.id === 'VK002').message, 'test names unknown req_id: (none)');
});

test('VK003 and VK004 fire on the latest run and on a missing result', () => {
  assert.deepEqual(subjects(sample(), 'VK003'), ['TC-004']);
  assert.deepEqual(subjects(sample(), 'VK004'), ['TC-012']);
  assert.deepEqual(subjects(withSet({}), 'VK003'), []);
});

test('VK005 fires only for a high risk requirement with unscripted tests', () => {
  assert.deepEqual(subjects(sample(), 'VK005'), ['REQ-002']);
  const unscripted = CLEAN.tests.replace('OQ,scripted', 'OQ,unscripted');
  assert.deepEqual(subjects(withSet({ tests: unscripted }), 'VK005'), ['REQ-001']);
});

test('VK006 fires when lower is above upper', () => {
  assert.deepEqual(subjects(withSet({ limits: CLEAN.limits.replace('148,152', '152,148') }), 'VK006'), ['P-01']);
  assert.deepEqual(subjects(withSet({}), 'VK006'), []);
});

test('VK007 fires for a measured value outside the limits with outcome pass', () => {
  const list = sample();
  assert.deepEqual(subjects(list, 'VK007'), ['TC-003']);
  assert.match(list.find((f) => f.id === 'VK007').message, /measured 153\.1 is outside 148 to 152 degC/);
  const failed = CLEAN.results.replace('150.5,3,0,pass', '155,3,0,fail');
  assert.deepEqual(subjects(withSet({ results: failed }), 'VK007'), []);
});

test('VK008 uses total failures as c and the risk of the requirement', () => {
  assert.deepEqual(subjects(sample(), 'VK008'), ['TC-010']);
  assert.deepEqual(subjects(withSet({ results: CLEAN.results.replace('13.0,59,0', '13.0,58,0') }), 'VK008'), ['TC-002']);
  const oneFailure = withSet({ results: CLEAN.results.replace('13.0,59,0', '13.0,92,1') });
  assert.match(oneFailure.find((f) => f.id === 'VK008').message, /needs 93$/);
});

test('VK009 fires once for each duplicate ID type', () => {
  const list = withSet({
    requirements: CLEAN.requirements + 'REQ-001,Again,high,OQ,s\n',
    limits: CLEAN.limits + 'P-01,REQ-001,Again,degC,1,2,\n',
    tests: CLEAN.tests + 'TC-001,REQ-001,OQ,scripted,P-01,3,Again\n',
    results: CLEAN.results + 'TC-001,R1,150,3,0,pass,Tester A,2026-01-10\n',
  });
  assert.deepEqual(subjects(list, 'VK009'), ['P-01', 'REQ-001', 'TC-001', 'TC-001/R1']);
});

test('VK010 reports each unknown enum value with its name', () => {
  const list = withSet({
    requirements: CLEAN.requirements.replace('high,OQ', 'severe,XQ'),
    tests: CLEAN.tests.replace('OQ,scripted', 'OQ,manual'),
    results: CLEAN.results.replace('0,pass,Tester A', '0,ok,Tester A'),
  });
  const found = list.filter((f) => f.id === 'VK010');
  assert.deepEqual(found.map((f) => f.subject), ['REQ-001', 'TC-001', 'TC-001/R1']);
  assert.equal(found[0].message, "unknown value: risk='severe', stage='XQ'");
});

test('VK011 fires when the stage of a test differs from the requirement', () => {
  assert.deepEqual(subjects(sample(), 'VK011'), ['TC-006']);
  assert.deepEqual(subjects(withSet({}), 'VK011'), []);
});

test('findings sort by id then subject and the planted IDs fire once', () => {
  const list = sample();
  const keys = list.map((f) => `${f.id} ${f.subject}`);
  assert.deepEqual(keys, [...keys].sort());
  const result = run('check', ...fileArgs(sampleFiles()));
  assert.equal(result.code, 1);
  assert.equal(result.out.trim().split('\n').length, 8);
});

test('the latest run uses the date, then the natural order of the run ID', () => {
  const results = CLEAN.results + 'TC-001,R10,150,3,0,fail,Tester A,2026-01-10\n'
    + 'TC-001,R9,150,3,0,pass,Tester A,2026-01-10\n';
  const rows = buildMatrix(loadData(writeSet(tempDir(), { results })));
  assert.equal(rows.find((r) => r.test_id === 'TC-001').last_outcome, 'fail');
});

test('the trace matrix has one row for each pair and one for a requirement with no test', () => {
  const rows = buildMatrix(loadData(sampleFiles()));
  assert.equal(rows.length, 13);
  const none = rows.find((r) => r.req_id === 'REQ-009');
  assert.equal(none.status, 'NO TEST');
  assert.equal(rows.filter((r) => r.req_id === 'REQ-006' || r.req_id === 'REQ-010').length, 3);
});
