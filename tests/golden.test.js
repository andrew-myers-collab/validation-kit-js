'use strict';
// Each golden case runs the port and compares it with the output of the original (see golden/README.md).
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { successRunN } = require('../src/samplesize');
const { tempDir } = require('./helpers');

const ROOT = path.resolve(__dirname, '..');
const GOLDEN = path.join(ROOT, 'golden');
const CLI = path.join(ROOT, 'bin', 'cli.js');
const cases = JSON.parse(fs.readFileSync(path.join(GOLDEN, 'cases.json'), 'utf-8'));

const lf = (text) => text.replace(/\r\n/g, '\n');
const readText = (file) => lf(fs.readFileSync(file, 'utf-8'));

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
  return found.sort();
}

// Replace the temp folder by {tmp} and use forward slashes in paths below it.
function normalize(text, tmp) {
  const forward = tmp.split(path.sep).join('/');
  return lf(text).split(tmp).join('{tmp}').split(forward).join('{tmp}')
    .replace(/\{tmp\}\S*/g, (m) => m.split('\\').join('/'));
}

for (const item of cases) {
  test(`golden ${item.name}`, () => {
    const tmp = tempDir();
    try {
      const forward = tmp.split(path.sep).join('/');
      const args = item.args.map((a) => a.replace('{tmp}', forward));
      const result = spawnSync(process.execPath, [CLI, ...args], { cwd: GOLDEN, encoding: 'utf-8' });
      assert.equal(result.status, item.exit, `exit code (stderr: ${result.stderr})`);
      const expected = path.join(GOLDEN, 'expected', item.name);
      const wantOut = readText(path.join(expected, 'stdout.txt'));
      const gotOut = normalize(result.stdout, tmp);
      if (item.json_stdout) assert.deepEqual(JSON.parse(gotOut), JSON.parse(wantOut));
      else assert.equal(gotOut, wantOut);
      if (item.exit === 2) assert.match(result.stderr, /error/);

      const wantTree = path.join(expected, 'tmp');
      const wantFiles = fs.existsSync(wantTree) ? listFiles(wantTree) : [];
      assert.deepEqual(listFiles(tmp), wantFiles, 'files written');
      for (const rel of wantFiles) {
        assert.equal(readText(path.join(tmp, ...rel.split('/'))), readText(path.join(wantTree, ...rel.split('/'))), rel);
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
}

test('golden sample size grid (441 values from the original)', () => {
  const grid = JSON.parse(fs.readFileSync(path.join(GOLDEN, 'samplesize-grid.json'), 'utf-8'));
  assert.equal(grid.length, 441);
  for (const [confidence, reliability, failures, n] of grid) {
    assert.equal(successRunN(confidence, reliability, failures), n, JSON.stringify([confidence, reliability, failures]));
  }
});

test('golden cases cover a clean case, planted defects, and edge cases', () => {
  const names = cases.map((c) => c.name);
  for (const prefix of ['clean-', 'sample-', 'edge-', 'error-', 'samplesize-']) {
    assert.ok(names.some((n) => n.startsWith(prefix)), prefix);
  }
  assert.ok(cases.filter((c) => c.exit === 0).length >= 3);
});
