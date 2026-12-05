'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { tempDir, run } = require('./helpers');
const { successRunN, zeroFailureN } = require('../src/samplesize');
const { ln, exp } = require('../src/mathx');

test('rule 1 gives the check values of the README', () => {
  for (const [c, r, n] of [[0.95, 0.95, 59], [0.95, 0.99, 299], [0.9, 0.9, 22], [0.9, 0.95, 45]]) {
    assert.equal(zeroFailureN(c, r), n, `${c} ${r}`);
  }
});

test('rule 2 gives 93 for one failure and 124 for two', () => {
  assert.equal(successRunN(0.95, 0.95, 1), 93);
  assert.equal(successRunN(0.95, 0.95, 2), 124);
});

test('with c = 0 rule 2 equals rule 1', () => {
  for (const [c, r] of [[0.95, 0.95], [0.95, 0.99], [0.9, 0.9], [0.9, 0.95], [0.75, 0.5], [0.99, 0.999]]) {
    assert.equal(successRunN(c, r, 0), zeroFailureN(c, r));
  }
});

test('the command prints n, and out of range values give exit 2', () => {
  assert.deepEqual(run('samplesize', '--confidence', '0.95', '--reliability', '0.95'), { code: 0, out: '59\n', err: '' });
  for (const [c, r] of [['1.0', '0.9'], ['0.0', '0.9'], ['0.9', '1.0'], ['0.9', '-0.1']]) {
    assert.equal(run('samplesize', '--confidence', c, '--reliability', r).code, 2, `${c} ${r}`);
  }
  assert.equal(run('samplesize', '--confidence', '0.99', '--reliability', '0.99999').code, 2);
});

test('--risk looks up the table, and a custom table file replaces it', () => {
  assert.equal(run('samplesize', '--risk', 'high').out, '299\n');
  assert.equal(run('samplesize', '--risk', 'medium').out, '59\n');
  assert.equal(run('samplesize', '--risk', 'low').out, '22\n');
  const file = path.join(tempDir(), 'risk.json');
  fs.writeFileSync(file, JSON.stringify({ high: { confidence: 0.9, reliability: 0.95 }, medium: { confidence: 0.9, reliability: 0.9 },
    low: { confidence: 0.5, reliability: 0.5 } }));
  assert.equal(run('samplesize', '--risk', 'high', '--risk-table', file).out, '45\n');
  fs.writeFileSync(file, '{not json');
  assert.equal(run('samplesize', '--risk', 'high', '--risk-table', file).code, 2);
  fs.writeFileSync(file, JSON.stringify({ high: { confidence: 2, reliability: 0.9 } }));
  assert.equal(run('samplesize', '--risk', 'high', '--risk-table', file).code, 2);
});

test('JSON output has sorted keys and a two-space indent', () => {
  const result = run('samplesize', '--risk', 'medium', '--failures', '1', '--format', 'json');
  assert.equal(result.code, 0);
  assert.equal(result.out, '{\n  "confidence": 0.95,\n  "failures": 1,\n  "n": 93,\n  "reliability": 0.95,\n  "risk": "medium"\n}\n');
});

test('--risk with --confidence, or a missing value, gives exit 2', () => {
  assert.equal(run('samplesize', '--risk', 'high', '--confidence', '0.9').code, 2);
  assert.equal(run('samplesize', '--confidence', '0.9').code, 2);
});

test('the exact log and exp agree with the built-in functions within one unit in the last place', () => {
  for (const x of [0.5, 0.9, 0.95, 0.99, 3, 10, 1e-5, 123456.789]) {
    assert.ok(Math.abs(ln(x) - Math.log(x)) <= 4.5e-16 * Math.max(1, Math.abs(Math.log(x))), `ln ${x}`);
  }
  for (const y of [-50, -3.5, -0.98, 0, 0.5, 2, 40]) {
    assert.ok(Math.abs(exp(y) - Math.exp(y)) <= 4.5e-16 * Math.exp(y), `exp ${y}`);
  }
  assert.equal(ln(1), 0);
  assert.equal(exp(0), 1);
});
