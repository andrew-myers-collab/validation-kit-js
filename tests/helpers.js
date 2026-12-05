'use strict';
// Shared test helpers: temp folders, clean data set, in-process CLI runner.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { main } = require('../src/cli');
const { load } = require('../src/inputs');

const CLEAN = {
  requirements: 'req_id,text,risk,stage,source\n'
    + 'REQ-001,Heater holds temperature,high,OQ,URS-TEST s1\n'
    + 'REQ-002,Production seals are strong,medium,PQ,URS-TEST s2\n',
  limits: 'param_id,req_id,name,unit,lower,upper,nominal\n'
    + 'P-01,REQ-001,Temperature,degC,148,152,150\n'
    + 'P-02,REQ-002,Peel strength,N,12,,\n',
  tests: 'test_id,req_ids,stage,method,param_id,samples_planned,steps\n'
    + 'TC-001,REQ-001,OQ,scripted,P-01,3,Set 150|Record\n'
    + 'TC-002,REQ-002,PQ,scripted,P-02,59,Run lot|Peel test\n',
  results: 'test_id,run_id,measured,samples_tested,failures,outcome,executed_by,executed_on\n'
    + 'TC-001,R1,150.5,3,0,pass,Tester A,2026-01-10\n'
    + 'TC-002,R1,13.0,59,0,pass,Tester B,2026-01-11\n',
};

const SAMPLES = path.resolve(__dirname, '..', 'samples');
const sampleFiles = () => Object.fromEntries(['requirements', 'limits', 'tests', 'results']
  .map((kind) => [kind, path.join(SAMPLES, `${kind}.csv`)]));

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'vkit-'));
}

// Write the clean set with any file text replaced. Return the paths.
function writeSet(dir, changes = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const paths = {};
  for (const [kind, text] of Object.entries({ ...CLEAN, ...changes })) {
    paths[kind] = path.join(dir, `${kind}.csv`);
    fs.writeFileSync(paths[kind], text);
  }
  return paths;
}

// Run the CLI in this process. Return {code, out, err}.
function run(...argv) {
  let out = '';
  let err = '';
  const io = {
    out: (t) => { out += t; },
    print: (t) => { out += `${t}\n`; },
    err: (t) => { err += t; },
  };
  const code = main(argv.map(String), io);
  return { code, out, err };
}

const fileArgs = (paths) => ['requirements', 'limits', 'tests', 'results'].flatMap((k) => [`--${k}`, paths[k]]);
const loadData = (paths) => load(paths);

module.exports = { CLEAN, tempDir, writeSet, run, fileArgs, loadData, sampleFiles, SAMPLES };
