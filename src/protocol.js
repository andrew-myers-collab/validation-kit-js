'use strict';
// IQ/OQ/PQ protocol drafts in Markdown (rule 4).
const fs = require('node:fs');
const path = require('node:path');
const { STAGES, firstBy } = require('./inputs');
const { cmp, num } = require('./pyfmt');
const { limitText } = require('./trace');

const ROLES = [
  ['Validation Engineer', 'Write the protocol, run or direct the tests, and record results.'],
  ['Test Lead', 'Assign testers and make sure tests follow the written steps.'],
  ['Tester', 'Do the steps and record actual results, initials, and date.'],
  ['Quality Engineer', 'Review the protocol, deviations, and results.'],
];

const cell = (value) => String(value).replace(/\|/g, '\\|');
const blank = (v) => (v === null ? '' : num(v));
const tableRow = (cells) => '| ' + cells.join(' | ') + ' |';

// Return the Markdown text of the protocol draft for one stage.
function render(data, stage, date = null, capability = null, cpkMin = 1.33) {
  const reqs = firstBy(data.requirements, 'req_id');
  const limits = firstBy(data.limits, 'param_id');
  const tests = firstBy(data.tests, 'test_id');
  const stageTests = [...tests.keys()].sort(cmp).map((t) => tests.get(t)).filter((t) => t.stage === stage);
  const stageReqs = [...reqs.keys()].filter((r) => reqs.get(r).stage === stage).sort(cmp);
  const used = new Set(stageTests.map((t) => t.param_id).filter(Boolean));
  const params = [...limits.keys()]
    .filter((p) => used.has(p) || stageReqs.includes(limits.get(p).req_id)).sort(cmp);

  const out = [
    `# ${stage} Protocol (DRAFT)`, '',
    '| Field | Value |', '|---|---|',
    '| Document ID | DOC-ID-TBD |', '| Revision | A |',
    `| Date | ${date || 'UNDATED'} |`, `| Stage | ${stage} |`, '',
    '> DRAFT made by validation-kit. This draft is not a validated, approved, or compliant protocol. '
      + 'A qualified person must review and complete it.', '',
    '## Purpose', '',
    `Give objective evidence that the system meets the ${stage} requirements in the Scope section.`, '',
    '## Scope', '',
  ];
  const scope = stageReqs.map((r) => `- ${r}: ${reqs.get(r).text} (risk: ${reqs.get(r).risk}, source: ${reqs.get(r).source})`);
  out.push(...(scope.length > 0 ? scope : ['- No requirements for this stage.']));
  out.push('', '## Responsibilities', '', '| Role | Responsibility |', '|---|---|');
  out.push(...ROLES.map(([role, task]) => `| ${role} | ${task} |`));

  const head = ['Param', 'Name', 'Unit', 'Lower', 'Upper', 'Linked req'];
  // The Limit text column shows only when a limit has text and no bounds.
  const shown = params.filter((p) => limits.get(p).limit_text && limits.get(p).lower === null && limits.get(p).upper === null);
  if (shown.length > 0) head.push('Limit text');
  const capItems = (capability || []).filter((c) => used.has(c.param_id));
  if (capItems.length > 0) head.push('Target', 'Prior evidence');

  const rows = params.map((p) => {
    const limit = limits.get(p);
    const row = [p, cell(limit.name), cell(limit.unit), blank(limit.lower), blank(limit.upper), limit.req_id];
    if (shown.length > 0) row.push(shown.includes(p) ? cell(limit.limit_text) : '');
    if (capItems.length > 0) row.push('', '');
    return row;
  });
  for (const item of [...capItems].sort((a, b) => cmp(a.param_id, b.param_id))) {
    const p = item.param_id;
    const row = [p, 'Process capability', '', '', '', limits.has(p) ? limits.get(p).req_id : ''];
    if (shown.length > 0) row.push('');
    row.push(`Cpk >= ${num(cpkMin)}`, `cpk ${num(item.cpk)}, n = ${item.n}`);
    rows.push(row);
  }
  out.push('', '## Acceptance Criteria', '', tableRow(head), '|' + '---|'.repeat(head.length));
  out.push(...rows.map(tableRow));
  out.push('', '## Test Procedure', '');
  if (stageTests.length === 0) out.push('No tests for this stage.', '');
  for (const test of stageTests) {
    const param = test.param_id;
    const paramLine = limits.has(param)
      ? `${param} (${limits.get(param).name}): ${limitText(limits.get(param))}` : (param || 'none');
    out.push(`### ${test.test_id}`, '',
      `- Requirements: ${test.req_ids.join(', ') || 'none'}`,
      `- Method: ${test.method}`, `- Parameter: ${paramLine}`,
      `- Samples planned: ${test.samples_planned}`, '',
      '| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |',
      '|---|---|---|---|---|---|');
    test.steps.forEach((step, i) => {
      const last = i === test.steps.length - 1;
      const expected = last && limits.has(param) ? limitText(limits.get(param)) : 'Step done as written';
      out.push(`| ${i + 1} | ${cell(step)} | ${cell(expected)} |  |  |  |`);
    });
    out.push('');
  }
  out.push('## Deviations', '', '| No. | Description | Impact | Resolution |', '|---|---|---|---|',
    '|  |  |  |  |', '|  |  |  |  |', '',
    '## Approval', '', '| Function | Role | Signature | Date |', '|---|---|---|---|',
    '| Prepared by |  |  |  |', '| Reviewed by |  |  |  |', '| Approved by |  |  |  |', '');
  return out.join('\n');
}

// Write protocol-<STAGE>.md for one stage or ALL. Return the paths.
function writeProtocols(data, stage, outDir, date = null, capability = null, cpkMin = 1.33) {
  fs.mkdirSync(outDir, { recursive: true });
  const paths = [];
  for (const one of stage === 'ALL' ? STAGES : [stage]) {
    const file = path.join(outDir, `protocol-${one}.md`);
    fs.writeFileSync(file, render(data, one, date, capability, cpkMin));
    paths.push(file);
  }
  return paths;
}

module.exports = { writeProtocols };
