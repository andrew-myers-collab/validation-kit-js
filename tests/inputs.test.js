'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { CLEAN, tempDir, writeSet, run, fileArgs, loadData, sampleFiles } = require('./helpers');
const { parseCsv, formatCsv } = require('../src/csv');

const fields = (text) => parseCsv(text).map((r) => r.fields);

test('the sample files parse into the expected rows and fields', () => {
  const data = loadData(sampleFiles());
  assert.deepEqual(['requirements', 'limits', 'tests', 'results'].map((k) => data[k].length), [10, 8, 12, 16]);
  const test7 = data.tests.find((t) => t.test_id === 'TC-007');
  assert.deepEqual(test7.req_ids, ['REQ-006', 'REQ-010']);
  assert.deepEqual(test7.steps, ['Measure supply voltage', 'Check calibration label date']);
  assert.equal(data.limits[0].lower, 148);
  assert.equal(data.results[0].samples_tested, 3);
});

test('the CSV reader handles quotes, doubled quotes, commas, and line breaks in a field', () => {
  assert.deepEqual(fields('a,"b,c","d ""e"" f"\n'), [['a', 'b,c', 'd "e" f']]);
  assert.deepEqual(fields('a,"line1\nline2",c\n'), [['a', 'line1\nline2', 'c']]);
  assert.deepEqual(fields('a,b\r\nc,d\r\n'), [['a', 'b'], ['c', 'd']]);
  assert.deepEqual(fields('a,b'), [['a', 'b']]);
  assert.deepEqual(fields('a,\n'), [['a', '']]);
  assert.deepEqual(fields('\n'), [[]]);
});

test('the CSV reader gives the number of the last line of each record', () => {
  const lines = parseCsv('h1,h2\n"a\nb",c\nd,e').map((r) => r.line);
  assert.deepEqual(lines, [1, 3, 4]);
});

test('the CSV writer quotes only when needed and ends lines with \\n', () => {
  assert.equal(formatCsv(['a', 'b'], [{ a: 'x,y', b: 'say "hi"' }, { a: 1, b: '' }]), 'a,b\n"x,y","say ""hi"""\n1,\n');
});

test('blank lines, blank rows, extra fields, short rows, a BOM, and CRLF line ends are accepted', () => {
  const dir = tempDir();
  const limits = '﻿param_id,req_id,name,unit,lower,upper,nominal\r\n\r\nP-01,REQ-001,Temperature,degC,,,\r\n,,,,,,\r\nP-02,REQ-002,Peel,N,1,2,3,extra\r\nP-03\r\n';
  const paths = writeSet(dir, { limits });
  const data = loadData(paths);
  assert.deepEqual(data.limits.map((l) => l.param_id), ['P-01', 'P-02', 'P-03']);
  assert.equal(data.limits[0].lower, null);
  assert.equal(data.limits[2].name, '');
});

test('a missing file gives exit 2', () => {
  const paths = writeSet(tempDir());
  paths.requirements = path.join(tempDir(), 'nothing.csv');
  const result = run('check', ...fileArgs(paths));
  assert.equal(result.code, 2);
  assert.match(result.err, /cannot read file/);
});

test('an empty file gives exit 2 and names the missing columns', () => {
  const dir = tempDir();
  const paths = writeSet(dir, { requirements: '' });
  const result = run('check', ...fileArgs(paths));
  assert.equal(result.code, 2);
  assert.match(result.err, /missing column\(s\): req_id, text, risk, stage, source/);
});

test('a missing column gives exit 2', () => {
  const paths = writeSet(tempDir(), { requirements: 'req_id,text,risk,stage\nREQ-001,x,high,OQ\n' });
  const result = run('check', ...fileArgs(paths));
  assert.equal(result.code, 2);
  assert.match(result.err, /missing column\(s\): source/);
});

test('a bad number, integer, or date gives exit 2 with the line number', () => {
  const bad = (changes) => run('check', ...fileArgs(writeSet(tempDir(), changes)));
  const number = bad({ limits: CLEAN.limits.replace('148,152', 'abc,152') });
  assert.equal(number.code, 2);
  assert.match(number.err, /limits\.csv line 2 lower: bad number 'abc'/);
  assert.equal(bad({ limits: CLEAN.limits.replace('148,152', 'nan,152') }).code, 2);
  assert.equal(bad({ tests: CLEAN.tests.replace(',3,Set', ',0,Set') }).code, 2);
  assert.equal(bad({ tests: CLEAN.tests.replace(',3,Set', ',x,Set') }).code, 2);
  assert.equal(bad({ results: CLEAN.results.replace('0,pass,Tester A,2026-01-10', '-1,pass,Tester A,2026-01-10') }).code, 2);
  assert.equal(bad({ results: CLEAN.results.replace('2026-01-10', '2026-02-30') }).code, 2);
  assert.equal(bad({ results: CLEAN.results.replace('2026-01-10', '10/01/2026') }).code, 2);
});

test('a wrong option, a bad choice, or a missing option gives exit 2', () => {
  const paths = writeSet(tempDir());
  assert.equal(run('check', ...fileArgs(paths), '--bogus').code, 2);
  assert.equal(run('check', ...fileArgs(paths), '--format', 'xml').code, 2);
  assert.equal(run('check', '--requirements', paths.requirements).code, 2);
  assert.equal(run('protocol', '--requirements', paths.requirements, '--limits', paths.limits, '--tests', paths.tests,
    '--stage', 'XQ', '--out', tempDir()).code, 2);
  assert.equal(run('samplesize', '--confidence', 'abc', '--reliability', '0.9').code, 2);
  assert.equal(run('frobnicate').code, 2);
  assert.equal(run().code, 2);
});

test('options accept =value, a unique prefix, and a negative number as a value', () => {
  assert.equal(run('samplesize', '--confidence=0.95', '--reliability', '0.95').out, '59\n');
  assert.equal(run('samplesize', '--conf', '0.95', '--rel', '0.95').out, '59\n');
  assert.equal(run('samplesize', '--confidence', '0.9', '--reliability', '0.9', '--failures', '-1').code, 2);
  assert.equal(run('samplesize', '--confidence', '0.9', '--reliability', '0.9', '--fail', '1').code, 0);
});

test('--help gives exit 0 and prints the disclaimer', () => {
  for (const argv of [['--help'], ['check', '--help'], ['pack', '-h']]) {
    const result = run(...argv);
    assert.equal(result.code, 0);
    assert.match(result.out, /usage: vkit/);
  }
  assert.match(run('--help').out, /does not make a process validated or compliant/);
});

test('the trace --out option needs a .csv or .md ending', () => {
  const paths = writeSet(tempDir());
  const dir = tempDir();
  assert.equal(run('trace', ...fileArgs(paths), '--out', path.join(dir, 'x.txt')).code, 2);
  assert.equal(run('trace', ...fileArgs(paths), '--out', path.join(dir, 'x.csv')).code, 0);
  assert.ok(fs.readFileSync(path.join(dir, 'x.csv'), 'utf-8').startsWith('req_id,risk,stage,test_id'));
});
