'use strict';
// Trace matrix, limit text, and the VK checks.
const { METHODS, OUTCOMES, RISKS, STAGES, firstBy } = require('./inputs');
const { DEFAULT_RISK_TABLE, successRunN, toFloat } = require('./samplesize');
const { ValueError } = require('./errors');
const { cmp, num, quote, naturalCompare, textTable, markdownTable } = require('./pyfmt');
const { formatCsv } = require('./csv');

const MATRIX_COLUMNS = ['req_id', 'risk', 'stage', 'test_id', 'method', 'param_id', 'limit', 'runs',
  'samples_tested', 'failures', 'last_outcome', 'status'];
const STATUSES = ['PASS', 'FAIL', 'NOT RUN', 'NO TEST'];

// Rule 5: show the bounds of a limit as text.
function limitText(limit) {
  if (!limit) return 'see requirement text';
  if (limit.lower === null && limit.upper === null) return limit.limit_text || 'see requirement text';
  const unit = limit.unit ? ` ${limit.unit}` : '';
  if (limit.lower !== null && limit.upper !== null) return `${num(limit.lower)} to ${num(limit.upper)}${unit}`;
  if (limit.lower !== null) return `>= ${num(limit.lower)}${unit}`;
  return `<= ${num(limit.upper)}${unit}`;
}

// Group result rows by test_id. The first row wins for a repeated test_id and run_id.
function runsByTest(data) {
  const unique = new Map();
  for (const row of data.results) {
    const key = JSON.stringify([row.test_id, row.run_id]);
    if (!unique.has(key)) unique.set(key, row);
  }
  const grouped = new Map();
  for (const row of unique.values()) {
    if (!grouped.has(row.test_id)) grouped.set(row.test_id, []);
    grouped.get(row.test_id).push(row);
  }
  return grouped;
}

// The run with the latest executed_on, then the highest run_id. The first run wins a tie.
function latestRun(runs) {
  return runs.reduce((best, run) => {
    const order = cmp(run.executed_on, best.executed_on) || naturalCompare(run.run_id, best.run_id);
    return order > 0 ? run : best;
  });
}

// Rule 6: one row per (req_id, test_id) pair plus one row per requirement with no test.
function buildMatrix(data) {
  const reqs = firstBy(data.requirements, 'req_id');
  const limits = firstBy(data.limits, 'param_id');
  const tests = firstBy(data.tests, 'test_id');
  const runs = runsByTest(data);
  const rows = [];
  for (const reqId of [...reqs.keys()].sort(cmp)) {
    const base = { req_id: reqId, risk: reqs.get(reqId).risk, stage: reqs.get(reqId).stage };
    const linked = [...tests.keys()].filter((t) => tests.get(t).req_ids.includes(reqId)).sort(cmp);
    if (linked.length === 0) {
      rows.push({ ...base, test_id: '', method: '', param_id: '', limit: '', runs: 0, samples_tested: 0,
        failures: 0, last_outcome: '', status: 'NO TEST' });
    }
    for (const testId of linked) {
      const test = tests.get(testId);
      const testRuns = runs.get(testId) || [];
      const last = testRuns.length > 0 ? latestRun(testRuns).outcome : '';
      const status = testRuns.length === 0 ? 'NOT RUN' : last === 'pass' ? 'PASS' : 'FAIL';
      rows.push({ ...base, test_id: testId, method: test.method, param_id: test.param_id,
        limit: limitText(limits.get(test.param_id)), runs: testRuns.length,
        samples_tested: sum(testRuns, 'samples_tested'), failures: sum(testRuns, 'failures'),
        last_outcome: last, status });
    }
  }
  return rows;
}

function sum(rows, key) {
  return rows.reduce((total, row) => total + row[key], 0);
}

function statusCounts(rows) {
  return Object.fromEntries(STATUSES.map((s) => [s, rows.filter((row) => row.status === s).length]));
}

// Run checks VK001 to VK011. Each check fires once per subject. Sort by id, then subject.
function findings(data, riskTable = DEFAULT_RISK_TABLE) {
  const found = new Map();
  const add = (id, severity, subject, message) => {
    const key = JSON.stringify([id, subject]);
    if (!found.has(key)) found.set(key, { id, severity, subject, message });
  };

  // VK009 duplicate IDs and VK010 unknown enum values.
  const idKeys = { requirements: ['req_id'], limits: ['param_id'], tests: ['test_id'], results: ['test_id', 'run_id'] };
  const enums = {
    requirements: { risk: RISKS, stage: STAGES },
    tests: { stage: STAGES, method: METHODS },
    results: { outcome: OUTCOMES },
  };
  for (const [kind, keys] of Object.entries(idKeys)) {
    const seen = new Set();
    for (const row of data[kind]) {
      const subject = keys.map((k) => row[k]).join('/');
      if (seen.has(subject)) add('VK009', 'ERROR', subject, `duplicate ID in ${kind} file`);
      seen.add(subject);
      const bad = Object.entries(enums[kind] || {})
        .filter(([field, allowed]) => !allowed.includes(row[field]))
        .map(([field]) => `${field}=${quote(row[field])}`);
      if (bad.length > 0) add('VK010', 'ERROR', subject, `unknown value: ${bad.join(', ')}`);
    }
  }

  const reqs = firstBy(data.requirements, 'req_id');
  const limits = firstBy(data.limits, 'param_id');
  const tests = firstBy(data.tests, 'test_id');
  const runs = runsByTest(data);

  for (const [paramId, limit] of limits) {
    if (limit.lower !== null && limit.upper !== null && limit.lower > limit.upper) {
      add('VK006', 'ERROR', paramId, `limit lower ${num(limit.lower)} > upper ${num(limit.upper)}`);
    }
  }

  for (const [reqId, req] of reqs) {
    const linked = [...tests.values()].filter((t) => t.req_ids.includes(reqId));
    if (linked.length === 0) {
      add('VK001', 'ERROR', reqId, 'requirement has no test');
    } else if (req.risk === 'high' && linked.every((t) => t.method === 'unscripted')) {
      add('VK005', 'WARN', reqId, 'high risk requirement has only unscripted tests');
    }
  }

  for (const [testId, test] of tests) {
    const missing = test.req_ids.filter((r) => !reqs.has(r));
    if (missing.length > 0 || test.req_ids.length === 0) {
      add('VK002', 'ERROR', testId, `test names unknown req_id: ${missing.join(', ') || '(none)'}`);
    }
    for (const reqId of test.req_ids) {
      const req = reqs.get(reqId);
      if (req && STAGES.includes(req.stage) && STAGES.includes(test.stage) && req.stage !== test.stage) {
        add('VK011', 'WARN', testId, `test stage ${test.stage} differs from ${reqId} stage ${req.stage}`);
      }
    }
    const testRuns = runs.get(testId) || [];
    if (testRuns.length === 0) {
      add('VK004', 'WARN', testId, 'test has no result row');
      continue;
    }
    const last = latestRun(testRuns);
    if (last.outcome === 'fail') add('VK003', 'ERROR', testId, `latest run ${last.run_id} failed`);
    const limit = limits.get(test.param_id);
    if (limit) {
      for (const run of testRuns) {
        const value = run.measured;
        const outside = value !== null && (
          (limit.lower !== null && value < limit.lower) || (limit.upper !== null && value > limit.upper));
        if (outside && run.outcome === 'pass') {
          add('VK007', 'ERROR', testId,
            `run ${run.run_id} measured ${num(value)} is outside ${limitText(limit)} but outcome is pass`);
        }
      }
    }
    if (test.stage === 'PQ') {
      const tested = sum(testRuns, 'samples_tested');
      const failed = sum(testRuns, 'failures');
      for (const reqId of test.req_ids) {
        const risk = reqs.has(reqId) ? reqs.get(reqId).risk : null;
        const level = risk !== null && Object.hasOwn(riskTable, risk) ? riskTable[risk] : null;
        if (!level) continue;
        let needed = null;
        try {
          needed = successRunN(toFloat(level.confidence), toFloat(level.reliability), failed);
        } catch (error) {
          if (!(error instanceof ValueError)) throw error;
        }
        if (needed === null || tested < needed) {
          add('VK008', 'ERROR', testId, `${tested} samples tested with ${failed} failures; `
            + `${reqId} (${risk} risk) needs ${needed || 'more than 100000'}`);
        }
      }
    }
  }

  return sortFindings([...found.values()]);
}

function sortFindings(list) {
  return list.sort((a, b) => cmp(a.id, b.id) || cmp(a.subject, b.subject));
}

function hasError(list) {
  return list.some((f) => f.severity === 'ERROR');
}

function findingLine(f) {
  return `${f.id} ${f.severity} ${f.subject}  ${f.message}`;
}

const matrixCsv = (rows) => formatCsv(MATRIX_COLUMNS, rows);
const matrixMd = (rows) => markdownTable(MATRIX_COLUMNS, rows);
const matrixText = (rows) => textTable(MATRIX_COLUMNS, rows);

module.exports = {
  MATRIX_COLUMNS, STATUSES, limitText, buildMatrix, statusCounts, findings, sortFindings, hasError, findingLine,
  matrixCsv, matrixMd, matrixText,
};
