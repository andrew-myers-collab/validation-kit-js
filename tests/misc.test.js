'use strict';
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { tempDir, run } = require('./helpers');
const { num, dumps, naturalCompare, quote, textTable } = require('../src/pyfmt');

const ROOT = path.resolve(__dirname, '..');

test('num formats like the 15 digit general format', () => {
  const cases = [[150, '150'], [0.1, '0.1'], [148.5, '148.5'], [1e-5, '1e-05'], [1e17, '1e+17'], [123456789012345, '123456789012345'],
    [1234567890123456, '1.23456789012346e+15'], [0.0001, '0.0001'], [-2.5, '-2.5'], [0, '0'], [1 / 3, '0.333333333333333'], [153.1, '153.1']];
  for (const [value, text] of cases) assert.equal(num(value), text, String(value));
});

test('dumps sorts keys, indents by two spaces, escapes non-ASCII text, and ends with a newline', () => {
  assert.equal(dumps({ b: [1, 'x'], a: {}, c: [], d: null, e: 'é"' }),
    '{\n  "a": {},\n  "b": [\n    1,\n    "x"\n  ],\n  "c": [],\n  "d": null,\n  "e": "\\u00e9\\""\n}\n');
});

test('natural order puts R10 after R9, and quote uses double quotes when the text holds a single quote', () => {
  assert.deepEqual(['R10', 'R9', 'R1', 'R2'].sort(naturalCompare), ['R1', 'R2', 'R9', 'R10']);
  assert.equal(quote('severe'), "'severe'");
  assert.equal(quote("it's"), '"it\'s"');
});

test('textTable pads the columns and trims the end of each line', () => {
  assert.equal(textTable(['a', 'bb'], [{ a: 'xxx', bb: '' }]), 'a    bb\nxxx');
});

test('the demo exits 0 and prints the summary lines of the original', () => {
  const result = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'cli.js'), 'demo'], { encoding: 'utf-8', cwd: tempDir() });
  assert.equal(result.status, 0, result.stderr);
  const lines = result.stdout.trim().split('\n');
  assert.equal(lines[0], 'Sample size (C=0.95, R=0.95, c=0): 59');
  assert.equal(lines[1], 'Requirements: 10  Tests: 12  PASS: 10  FAIL: 1  NOT RUN: 1  NO TEST: 1');
  assert.equal(lines[2], 'Findings: 5 ERROR, 3 WARN');
  assert.ok(lines.includes('vkit check exit code: 1 (1 = ERROR findings found)'));
  assert.equal(lines.at(-1), 'Evidence pack: demo_out/pack (13 files, MANIFEST.sha256 verified)');
  assert.equal(lines.length, 13);
});

test('the extended demo prints the three extra lines of the original', () => {
  const result = run('demo', '--extended');
  assert.equal(result.code, 0);
  assert.match(result.out, /Capability: 3 characteristics, 4 findings/);
  assert.match(result.out, /CSA plan: 10 requirements, gaps: REQ-002 JUSTIFY, REQ-009 NO_TEST \(csa-plan exit code would be 1\)/);
  assert.match(result.out, /Extended pack: demo_out\/pack_extended \(15 files, MANIFEST\.sha256 verified\)/);
});

test('the demo output folder equals the demo_out of the original (golden files)', () => {
  run('demo', '--extended');
  const golden = path.join(ROOT, 'golden', 'expected', 'sample-pack', 'tmp', 'pack');
  for (const rel of ['findings.json', 'trace-matrix.csv', 'SUMMARY.md', 'protocols/protocol-OQ.md', 'MANIFEST.sha256']) {
    const want = fs.readFileSync(path.join(golden, ...rel.split('/')), 'utf-8').replace(/\r\n/g, '\n');
    const got = fs.readFileSync(path.join(ROOT, 'demo_out', 'pack', ...rel.split('/')), 'utf-8').replace(/\r\n/g, '\n');
    assert.equal(got, want, rel);
  }
});

test('sample-data writes the four sample CSV files', () => {
  const out = path.join(tempDir(), 'data');
  const result = run('sample-data', '--out', out);
  assert.equal(result.code, 0);
  assert.deepEqual(fs.readdirSync(out).sort(), ['limits.csv', 'requirements.csv', 'results.csv', 'tests.csv']);
});

test('the bin file runs as a program and returns the exit code of the command', () => {
  const result = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'cli.js'), 'samplesize', '--confidence', '2', '--reliability', '0.9'],
    { encoding: 'utf-8' });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /^error: confidence must be in \(0,1\), got 2/);
});
