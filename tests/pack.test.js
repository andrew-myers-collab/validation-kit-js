'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { tempDir, writeSet, run, fileArgs, sampleFiles } = require('./helpers');

const EXPECTED = ['SUMMARY.md', 'findings.json', 'inputs/limits.csv', 'inputs/requirements.csv', 'inputs/results.csv',
  'inputs/tests.csv', 'protocols/protocol-IQ.md', 'protocols/protocol-OQ.md', 'protocols/protocol-PQ.md',
  'sample-sizes.json', 'trace-matrix.csv', 'trace-matrix.md'];

function build(out, paths = sampleFiles(), ...extra) {
  return run('pack', ...fileArgs(paths), '--out', out, '--date', '2026-01-31', ...extra);
}

const manifest = (dir) => fs.readFileSync(path.join(dir, 'MANIFEST.sha256'), 'utf-8');

test('the manifest lists every file, sorted, with POSIX paths', () => {
  const out = path.join(tempDir(), 'pack');
  const result = build(out);
  assert.equal(result.code, 1);
  assert.match(result.out, /^wrote .* \(13 files\)/);
  const listed = manifest(out).trim().split('\n').map((line) => line.split('  ')[1]);
  assert.deepEqual(listed, [...EXPECTED].sort());
  assert.match(manifest(out), /^[0-9a-f]{64} {2}SUMMARY\.md$/m);
});

test('the same input and date give an identical pack, also over an old pack', () => {
  const dir = tempDir();
  build(path.join(dir, 'a'));
  build(path.join(dir, 'b'));
  assert.equal(manifest(path.join(dir, 'a')), manifest(path.join(dir, 'b')));
  build(path.join(dir, 'a'));
  assert.equal(manifest(path.join(dir, 'a')), manifest(path.join(dir, 'b')));
});

test('verify-pack passes on a new pack and fails after a change or a delete', () => {
  const out = path.join(tempDir(), 'pack');
  build(out);
  assert.deepEqual(run('verify-pack', out), { code: 0, out: 'OK: every hash matches\n', err: '' });
  fs.appendFileSync(path.join(out, 'SUMMARY.md'), 'edit\n');
  fs.rmSync(path.join(out, 'trace-matrix.md'));
  fs.writeFileSync(path.join(out, 'extra.txt'), 'x');
  const result = run('verify-pack', out);
  assert.equal(result.code, 1);
  assert.match(result.out, /changed: SUMMARY\.md/);
  assert.match(result.out, /missing: trace-matrix\.md/);
  assert.match(result.out, /not in manifest: extra\.txt/);
  assert.match(result.out, /FAIL\n$/);
});

test('verify-pack gives exit 2 when the manifest is missing', () => {
  assert.equal(run('verify-pack', tempDir()).code, 2);
});

test('pack refuses a folder that is not empty and is not a pack', () => {
  const out = tempDir();
  fs.writeFileSync(path.join(out, 'keep.txt'), 'x');
  const result = build(out);
  assert.equal(result.code, 2);
  assert.match(result.err, /not an evidence pack/);
  assert.ok(fs.existsSync(path.join(out, 'keep.txt')));
});

test('exit code is 1 for the sample data and 0 for the clean set', () => {
  assert.equal(build(path.join(tempDir(), 'pack')).code, 1);
  assert.equal(build(path.join(tempDir(), 'clean'), writeSet(tempDir())).code, 0);
});

test('--csa adds csa-plan.csv and --capability adds the capability file; the flags are off by default', () => {
  const dir = tempDir();
  const out = path.join(dir, 'pack');
  build(out, writeSet(dir));
  assert.ok(!fs.existsSync(path.join(out, 'csa-plan.csv')));
  assert.equal(manifest(out).trim().split('\n').length, 12);
  build(out, writeSet(dir), '--csa');
  assert.match(manifest(out), /csa-plan\.csv/);
  const cap = path.join(__dirname, '..', 'samples', 'capability.json');
  const result = build(out, sampleFiles(), '--capability', cap);
  assert.equal(result.code, 1);
  assert.match(manifest(out), /inputs\/capability\.json/);
  assert.match(fs.readFileSync(path.join(out, 'SUMMARY.md'), 'utf-8'), /## Capability/);
  assert.equal(run('verify-pack', out).code, 0);
});

test('a bad capability file stops the pack before the old pack is removed', () => {
  const dir = tempDir();
  const out = path.join(dir, 'pack');
  build(out);
  const bad = path.join(dir, 'bad.json');
  fs.writeFileSync(bad, '{}');
  assert.equal(build(out, sampleFiles(), '--capability', bad).code, 2);
  assert.equal(run('verify-pack', out).code, 0);
});
