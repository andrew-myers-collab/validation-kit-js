'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { CLEAN, tempDir, writeSet, run, fileArgs } = require('./helpers');

const LIMITS_TEXT = 'param_id,req_id,name,unit,lower,upper,nominal,limit_text\n'
  + 'P-01,REQ-001,Temperature,degC,148,152,150,ignored when bounds exist\n'
  + 'P-02,REQ-002,Peel strength,N,,,,Pass the peel test per DEMO-WI-1\n';

function protocol(paths, stage, ...extra) {
  const out = path.join(tempDir(), 'proto');
  const result = run('protocol', '--requirements', paths.requirements, '--limits', paths.limits, '--tests', paths.tests,
    '--stage', stage, '--out', out, '--date', '2026-01-31', ...extra);
  assert.equal(result.code, 0, result.err);
  return fs.readFileSync(path.join(out, `protocol-${stage}.md`), 'utf-8');
}

const section = (text, from, to) => text.split(from)[1].split(to)[0];

function capFile(dir, change = {}) {
  const item = { param_id: 'P-01', n: 60, mean: 150, sigma_within: 0.4, lsl: 148, usl: 152, cpk: 1.667 };
  const doc = { schema: 'vkit-capability/1', characteristics: [{ ...item, ...change },
    { param_id: 'P-02', n: 40, mean: 14, sigma_within: 0.4, lsl: 12, cpk: 1.667 }] };
  const file = path.join(dir, 'cap.json');
  fs.writeFileSync(file, JSON.stringify(doc));
  return file;
}

test('limit text shows in the matrix and the protocol only when a limit has text and no bounds', () => {
  const paths = writeSet(tempDir(), { limits: LIMITS_TEXT });
  const matrix = JSON.parse(run('trace', ...fileArgs(paths), '--format', 'json').out).matrix;
  const limits = Object.fromEntries(matrix.map((r) => [r.param_id, r.limit]));
  assert.equal(limits['P-02'], 'Pass the peel test per DEMO-WI-1');
  assert.equal(limits['P-01'], '148 to 152 degC');
  const text = protocol(paths, 'PQ');
  assert.match(section(text, '## Acceptance Criteria', '## Test Procedure'), /Limit text/);
  assert.ok(!text.includes('see requirement text'));
});

test('without the limit_text column the protocol keeps the plain table', () => {
  const paths = writeSet(tempDir());
  const text = protocol(paths, 'PQ');
  assert.match(text, /\| Param \| Name \| Unit \| Lower \| Upper \| Linked req \|/);
  assert.ok(!text.includes('Limit text'));
  const limits = writeSet(tempDir(), { limits: CLEAN.limits.replace('12,,', ',,') });
  assert.match(protocol(limits, 'PQ'), /see requirement text/);
});

test('the protocol has the header, the sections, and blank approval lines', () => {
  const text = protocol(writeSet(tempDir()), 'OQ');
  assert.ok(text.startsWith('# OQ Protocol (DRAFT)\n'));
  for (const heading of ['## Purpose', '## Scope', '## Responsibilities', '## Acceptance Criteria', '## Test Procedure', '## Deviations', '## Approval']) {
    assert.ok(text.includes(heading), heading);
  }
  assert.match(text, /\| Document ID \| DOC-ID-TBD \|/);
  assert.match(text, /\| Date \| 2026-01-31 \|/);
  assert.match(text, /\| 2 \| Record \| 148 to 152 degC \|/);
  assert.ok(text.endsWith('| Approved by |  |  |  |\n'));
});

test('--capability adds a Process capability row for the tests of the stage only', () => {
  const dir = tempDir();
  const paths = writeSet(dir);
  const oq = protocol(paths, 'OQ', '--capability', capFile(dir));
  const table = section(oq, '## Acceptance Criteria', '## Test Procedure');
  assert.match(table, /\| P-01 \| Process capability \|/);
  assert.match(table, /Cpk >= 1\.33/);
  assert.match(table, /cpk 1\.667, n = 60/);
  assert.ok(!oq.includes('| P-02 | Process capability |'));
  assert.match(protocol(paths, 'PQ', '--capability', capFile(dir)), /\| P-02 \| Process capability \|/);
  assert.match(protocol(paths, 'OQ', '--capability', capFile(dir), '--cpk-min', '1.67'), /Cpk >= 1\.67/);
});

test('the draft does not change without the flag, and a bad capability file gives exit 2', () => {
  const dir = tempDir();
  const paths = writeSet(dir);
  const plain = protocol(paths, 'OQ');
  assert.ok(!plain.includes('Process capability'));
  assert.notEqual(plain, protocol(paths, 'OQ', '--capability', capFile(dir)));
  const bad = path.join(dir, 'bad.json');
  fs.writeFileSync(bad, '{"schema": "x"}');
  const result = run('protocol', '--requirements', paths.requirements, '--limits', paths.limits, '--tests', paths.tests,
    '--stage', 'OQ', '--out', path.join(dir, 'o'), '--capability', bad);
  assert.equal(result.code, 2);
});

test('ALL writes three files and a bad --date gives exit 2', () => {
  const dir = tempDir();
  const paths = writeSet(dir);
  const out = path.join(dir, 'all');
  const result = run('protocol', '--requirements', paths.requirements, '--limits', paths.limits, '--tests', paths.tests,
    '--stage', 'ALL', '--out', out);
  assert.equal(result.code, 0);
  assert.equal(result.out.trim().split('\n').length, 3);
  assert.match(fs.readFileSync(path.join(out, 'protocol-IQ.md'), 'utf-8'), /\| Date \| UNDATED \|/);
  assert.match(fs.readFileSync(path.join(out, 'protocol-IQ.md'), 'utf-8'), /No requirements for this stage\./);
  assert.equal(run('protocol', '--requirements', paths.requirements, '--limits', paths.limits, '--tests', paths.tests,
    '--stage', 'OQ', '--out', out, '--date', '2026-13-45').code, 2);
});
