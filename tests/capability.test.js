'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { tempDir, writeSet, run, fileArgs, loadData } = require('./helpers');
const { findCapability, loadCapability } = require('../src/capability');

const ITEM = { param_id: 'P-01', n: 60, mean: 150.0, sigma_within: 0.4, lsl: 148.0, usl: 152.0, cp: 1.667,
  cpk: 1.667, control_limits: { chart: 'imr', lcl: 148.8, center: 150.0, ucl: 151.2 }, rules_fired: [] };
const ITEM_2 = { param_id: 'P-02', n: 40, mean: 14.0, sigma_within: 0.4, lsl: 12.0, cpk: 1.667 };

function doc(change = {}, top = {}) {
  return { schema: 'vkit-capability/1', source: 'synthetic', generated_on: '2026-11-10',
    characteristics: [{ ...ITEM, ...change }, { ...ITEM_2 }], ...top };
}

function writeJson(dir, name, value) {
  const file = path.join(dir, name);
  fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value));
  return file;
}

function ids(value, cpkMin) {
  const dir = tempDir();
  const items = loadCapability(writeJson(dir, 'cap.json', value));
  return findCapability(items, loadData(writeSet(dir)), cpkMin).map((f) => f.id);
}

test('a valid file has no findings', () => {
  assert.deepEqual(ids(doc()), []);
});

test('VK012 fires for a param_id that is not in limits.csv', () => {
  assert.deepEqual(ids(doc({ param_id: 'P-99' })), ['VK012']);
});

test('VK013 fires below the minimum cpk and follows --cpk-min', () => {
  assert.deepEqual(ids(doc({ sigma_within: 1.0, cpk: 0.667 })), ['VK013']);
  assert.deepEqual(ids(doc(), 2.0), ['VK013', 'VK013']);
});

test('VK014 fires when control limits lie outside the spec limits', () => {
  assert.deepEqual(ids(doc({ control_limits: { chart: 'imr', lcl: 147.5, center: 150.0, ucl: 151.2 } })), ['VK014']);
});

test('VK015 fires below 30 samples and not at 30', () => {
  assert.deepEqual(ids(doc({ n: 29 })), ['VK015']);
  assert.deepEqual(ids(doc({ n: 30 })), []);
});

test('VK016 fires when usl differs from limits.csv', () => {
  assert.deepEqual(ids(doc({ usl: 153.0 })), ['VK016']);
});

test('VK017 fires when control chart rules fired', () => {
  assert.deepEqual(ids(doc({ rules_fired: ['rule 1'] })), ['VK017']);
});

test('VK018 fires when cpk differs from the calculated value, also without lsl and usl', () => {
  assert.deepEqual(ids(doc({ cpk: 1.5 })), ['VK018']);
  const value = doc({ cpk: 1.5 });
  delete value.characteristics[0].lsl;
  delete value.characteristics[0].usl;
  assert.deepEqual(ids(value), ['VK018']);
});

test('capability-import exits 0 without an ERROR finding and prints one line per characteristic', () => {
  const dir = tempDir();
  const file = writeJson(dir, 'cap.json', doc());
  const result = run('capability-import', file, '--limits', writeSet(dir).limits);
  assert.equal(result.code, 0);
  assert.match(result.out, /No findings\./);
  assert.match(result.out, /P-01/);
});

test('capability-import exits 1 with an ERROR finding and 2 for a bad file', () => {
  const dir = tempDir();
  const limits = writeSet(dir).limits;
  const error = run('capability-import', writeJson(dir, 'a.json', doc({ param_id: 'P-99' })), '--limits', limits);
  assert.equal(error.code, 1);
  const schema = run('capability-import', writeJson(dir, 'b.json', doc({}, { schema: 'vkit-capability/2' })), '--limits', limits);
  assert.equal(schema.code, 2);
  assert.match(schema.err, /capability: schema:/);
  assert.equal(run('capability-import', writeJson(dir, 'c.json', '{not json'), '--limits', limits).code, 2);
  assert.equal(run('capability-import', writeJson(dir, 'd.json', doc({ sigma_within: 0 })), '--limits', limits).code, 2);
});

test('a missing key or a non-integer n gives exit 2', () => {
  const dir = tempDir();
  const limits = writeSet(dir).limits;
  const value = doc();
  delete value.characteristics[0].cpk;
  assert.equal(run('capability-import', writeJson(dir, 'a.json', value), '--limits', limits).code, 2);
  const text = '{"schema": "vkit-capability/1", "characteristics": [{"param_id": "P-01", "n": 5.5, "mean": 1, "sigma_within": 1, "cpk": 1}]}';
  const result = run('capability-import', writeJson(dir, 'b.json', text), '--limits', limits);
  assert.equal(result.code, 2);
  assert.match(result.err, /capability:/);
});

test('check and trace add the capability findings only with the flag', () => {
  const dir = tempDir();
  const paths = writeSet(dir);
  const cap = writeJson(dir, 'cap.json', doc({ n: 10 }));
  assert.equal(run('check', ...fileArgs(paths)).out, 'No findings.\n');
  for (const command of ['check', 'trace']) {
    const result = run(command, ...fileArgs(paths), '--capability', cap);
    assert.equal(result.code, 0);
    assert.match(result.out, /VK015 WARN P-01/);
  }
  assert.equal(run('check', ...fileArgs(paths), '--capability', writeJson(dir, 'bad.json', doc({}, { schema: 'x' }))).code, 2);
});
