'use strict';
// Read and parse the four CSV input files.
const fs = require('node:fs');
const { InputError } = require('./errors');
const { parseCsv } = require('./csv');
const { quote, parseFloatText, parseIntText, isIsoDate } = require('./pyfmt');

const RISKS = ['high', 'medium', 'low'];
const STAGES = ['IQ', 'OQ', 'PQ'];
const METHODS = ['scripted', 'unscripted'];
const OUTCOMES = ['pass', 'fail'];
const KINDS = ['requirements', 'limits', 'tests', 'results'];

const COLUMNS = {
  requirements: ['req_id', 'text', 'risk', 'stage', 'source'],
  limits: ['param_id', 'req_id', 'name', 'unit', 'lower', 'upper', 'nominal'],
  tests: ['test_id', 'req_ids', 'stage', 'method', 'param_id', 'samples_planned', 'steps'],
  results: ['test_id', 'run_id', 'measured', 'samples_tested', 'failures', 'outcome', 'executed_by', 'executed_on'],
};
// Optional columns. Code that needs them reads them. A missing column is not an error.
const OPTIONAL = { requirements: ['csa_impact', 'vendor_evidence'], limits: ['limit_text'] };

function toFloat(value, where) {
  if (value === '') return null;
  const number = parseFloatText(value);
  if (number === null || !Number.isFinite(number)) throw new InputError(`${where}: bad number ${quote(value)}`);
  return number;
}

function toInt(value, where, minimum) {
  const number = parseIntText(value);
  if (number === null) throw new InputError(`${where}: bad integer ${quote(value)}`);
  if (number < minimum) throw new InputError(`${where}: value ${number} is below ${minimum}`);
  return number;
}

function toDate(value, where) {
  if (!isIsoDate(value)) throw new InputError(`${where}: bad date ${quote(value)} (use YYYY-MM-DD)`);
  return value;
}

// Return the rows of one CSV file as a list of objects with trimmed string values.
function readCsv(path, kind) {
  let text;
  try {
    const bytes = fs.readFileSync(path);
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes);
  } catch (error) {
    throw new InputError(`${path}: cannot read file: ${error.message}`);
  }
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);

  const records = parseCsv(text);
  const header = records.length > 0 ? records[0].fields.map((name) => name.trim()) : [];
  const missing = COLUMNS[kind].filter((name) => !header.includes(name));
  if (missing.length > 0) throw new InputError(`${path}: missing column(s): ${missing.join(', ')}`);

  const keep = [...COLUMNS[kind], ...(OPTIONAL[kind] || []).filter((c) => header.includes(c))];
  const rows = [];
  for (const record of records.slice(1)) {
    if (record.fields.length === 0) continue; // blank line
    const raw = {};
    header.forEach((name, i) => {
      raw[name] = i < record.fields.length ? record.fields[i] : '';
    });
    const row = {};
    for (const key of keep) row[key] = raw[key].trim();
    if (!Object.values(row).some((v) => v !== '')) continue; // row with only blank values
    row._where = `${path} line ${record.line}`;
    rows.push(row);
  }
  return rows;
}

// Convert numeric, list, and date fields in place and return the rows.
function parse(kind, rows) {
  for (const row of rows) {
    const where = row._where;
    if (kind === 'limits') {
      for (const key of ['lower', 'upper', 'nominal']) row[key] = toFloat(row[key], `${where} ${key}`);
    } else if (kind === 'tests') {
      row.req_ids = row.req_ids.split(';').map((r) => r.trim()).filter(Boolean);
      row.samples_planned = toInt(row.samples_planned, `${where} samples_planned`, 1);
      row.steps = row.steps.split('|').map((s) => s.trim()).filter(Boolean);
    } else if (kind === 'results') {
      row.measured = toFloat(row.measured, `${where} measured`);
      row.samples_tested = toInt(row.samples_tested, `${where} samples_tested`, 0);
      row.failures = toInt(row.failures, `${where} failures`, 0);
      row.executed_on = toDate(row.executed_on, `${where} executed_on`);
    }
  }
  return rows;
}

// Load the files named in paths (an object kind -> path). Missing kinds become empty lists.
function load(paths) {
  const data = Object.fromEntries(KINDS.map((kind) => [kind, []]));
  for (const [kind, path] of Object.entries(paths)) data[kind] = parse(kind, readCsv(path, kind));
  return data;
}

// Index rows by key. The first row wins when an ID repeats.
function firstBy(rows, key) {
  const index = new Map();
  for (const row of rows) if (!index.has(row[key])) index.set(row[key], row);
  return index;
}

module.exports = { RISKS, STAGES, METHODS, OUTCOMES, KINDS, COLUMNS, load, firstBy };
