'use strict';
// Risk-based Computer Software Assurance (CSA) test plan. The plan is a draft for a qualified person.
const { InputError } = require('./errors');
const { firstBy } = require('./inputs');
const { quote, naturalCompare, textTable, markdownTable } = require('./pyfmt');
const { formatCsv } = require('./csv');

const COLUMNS = ['req_id', 'risk', 'csa_impact', 'approach', 'record_level', 'tests', 'scripted_tests', 'gap'];
const RECORD_LEVEL = {
  scripted: 'steps, expected result, actual result, pass or fail, tester, date',
  'limited-scripted': 'objective evidence and a pass or fail statement',
  unscripted: 'what was tested, issues found, conclusion, tester, date',
  'vendor-record': 'assessment of the vendor record, reference, conclusion',
};
const BLOCKING = ['NO_TEST', 'UNDER_TESTED'];

function choice(row, key, allowed) {
  const value = row[key] === undefined ? '' : row[key];
  if (!allowed.includes(value)) {
    throw new InputError(`${row._where} ${key}: bad value ${quote(value)} (use ${allowed.filter(Boolean).join(' or ')})`);
  }
  return value;
}

// Rule 2. A high risk requirement with not-high impact (JUSTIFY) gets limited-scripted.
function approachFor(risk, impact, vendorEvidence) {
  if (impact === 'high') return 'scripted';
  if (vendorEvidence === 'yes') return 'vendor-record';
  return risk === 'low' ? 'unscripted' : 'limited-scripted';
}

// Return one row per requirement, sorted by req_id in natural order.
function plan(data) {
  const tests = [...firstBy(data.tests, 'test_id').values()];
  const rows = [];
  for (const [reqId, req] of firstBy(data.requirements, 'req_id')) {
    const risk = choice(req, 'risk', ['high', 'medium', 'low']);
    const csa = choice(req, 'csa_impact', ['', 'high', 'not-high']);
    const vendor = choice(req, 'vendor_evidence', ['', 'yes', 'no']);
    const impact = csa || (risk === 'high' ? 'high' : 'not-high');
    const approach = approachFor(risk, impact, vendor);
    const linked = tests.filter((t) => t.req_ids.includes(reqId)).sort((a, b) => naturalCompare(a.test_id, b.test_id));
    const scripted = linked.filter((t) => t.method === 'scripted').map((t) => t.test_id);
    const gaps = new Set();
    if (linked.length === 0) gaps.add('NO_TEST');
    if (approach === 'scripted' && scripted.length === 0) gaps.add('UNDER_TESTED');
    if (risk === 'high' && impact === 'not-high') gaps.add('JUSTIFY');
    rows.push({
      req_id: reqId, risk, csa_impact: impact, approach, record_level: RECORD_LEVEL[approach],
      tests: linked.map((t) => t.test_id).join(';'), scripted_tests: scripted.join(';'),
      gap: [...gaps].sort().join(';') || 'OK',
    });
  }
  return rows.sort((a, b) => naturalCompare(a.req_id, b.req_id));
}

function hasGap(rows) {
  return rows.some((row) => row.gap.split(';').some((g) => BLOCKING.includes(g)));
}

module.exports = {
  COLUMNS, plan, hasGap,
  planCsv: (rows) => formatCsv(COLUMNS, rows),
  planMd: (rows) => markdownTable(COLUMNS, rows),
  planText: (rows) => textTable(COLUMNS, rows),
};
