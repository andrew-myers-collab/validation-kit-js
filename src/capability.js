'use strict';
// Import control limits and capability results (schema vkit-capability/1) and run checks VK012 to VK018.
const fs = require('node:fs');
const { InputError } = require('./errors');
const { firstBy } = require('./inputs');
const { num, quote } = require('./pyfmt');
const { sortFindings } = require('./trace');

const SCHEMA = 'vkit-capability/1';
const CPK_MIN_DEFAULT = 1.33;
const REQUIRED = ['param_id', 'n', 'mean', 'sigma_within', 'cpk'];
const OPTIONAL_NUMBERS = ['lsl', 'usl', 'cp', 'pp', 'ppk'];

const bad = (where, message) => {
  throw new InputError(`capability: ${where}: ${message}`);
};

function checkNumber(value, where) {
  if (typeof value !== 'number' || !Number.isFinite(value)) bad(where, `expected a finite number, got ${show(value)}`);
}

function show(value) {
  return typeof value === 'string' ? quote(value) : JSON.stringify(value);
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const has = (item, key) => item[key] !== undefined && item[key] !== null;

// Read and check one capability file. Return the list of characteristic objects.
function loadCapability(path) {
  let doc;
  try {
    doc = JSON.parse(fs.readFileSync(path, 'utf-8').replace(/^﻿/, ''));
  } catch (error) {
    if (error instanceof SyntaxError) throw new InputError(`capability: ${path}: bad JSON: ${error.message}`);
    throw new InputError(`capability: ${path}: cannot read file: ${error.message}`);
  }
  if (!isObject(doc)) bad(path, 'top level must be an object');
  if (doc.schema !== SCHEMA) bad('schema', `expected ${quote(SCHEMA)}, got ${show(doc.schema)}`);
  const items = doc.characteristics;
  if (!Array.isArray(items)) bad('characteristics', 'missing or not a list');
  items.forEach((item, index) => {
    const where = `characteristics[${index}]`;
    if (!isObject(item)) bad(where, 'must be an object');
    for (const key of REQUIRED) if (!has(item, key)) bad(where, `missing key ${quote(key)}`);
    if (typeof item.param_id !== 'string' || item.param_id.trim() === '') bad(`${where}.param_id`, 'must be a non-empty string');
    if (!Number.isInteger(item.n) || item.n < 1) bad(`${where}.n`, `expected an integer >= 1, got ${show(item.n)}`);
    for (const key of ['mean', 'sigma_within', 'cpk', ...OPTIONAL_NUMBERS]) {
      if (has(item, key)) checkNumber(item[key], `${where}.${key}`);
    }
    if (item.sigma_within <= 0) bad(`${where}.sigma_within`, 'must be greater than 0');
    const control = item.control_limits;
    if (control !== undefined && control !== null) {
      if (!isObject(control)) bad(`${where}.control_limits`, 'must be an object');
      for (const key of ['lcl', 'center', 'ucl']) {
        if (has(control, key)) checkNumber(control[key], `${where}.control_limits.${key}`);
      }
    }
    if ('rules_fired' in item && !Array.isArray(item.rules_fired)) bad(`${where}.rules_fired`, 'must be a list');
  });
  return items;
}

// Cpk from mean and sigma. File lsl and usl win. The bounds of limits.csv fill the gaps.
function expectedCpk(item, limit) {
  const lsl = has(item, 'lsl') ? item.lsl : limit ? limit.lower : null;
  const usl = has(item, 'usl') ? item.usl : limit ? limit.upper : null;
  const sides = [];
  if (usl !== null) sides.push(usl - item.mean);
  if (lsl !== null) sides.push(item.mean - lsl);
  return sides.length > 0 ? Math.min(...sides) / (3 * item.sigma_within) : null;
}

// Return findings VK012 to VK018. Each check fires once per param_id.
function findCapability(items, data, cpkMin = CPK_MIN_DEFAULT) {
  const limits = firstBy(data.limits, 'param_id');
  const found = new Map();
  const add = (id, severity, subject, message) => {
    const key = JSON.stringify([id, subject]);
    if (!found.has(key)) found.set(key, { id, severity, subject, message });
  };

  for (const item of items) {
    const pid = item.param_id;
    const limit = limits.get(pid);
    if (!limit) add('VK012', 'ERROR', pid, 'capability file names a param_id that is not in limits.csv');
    if (item.cpk < cpkMin) add('VK013', 'WARN', pid, `cpk ${num(item.cpk)} is below the minimum ${num(cpkMin)}`);
    const control = item.control_limits || {};
    if (limit) {
      const { lower, upper } = limit;
      const { lcl, ucl } = control;
      if ((has(control, 'lcl') && lower !== null && lcl < lower) || (has(control, 'ucl') && upper !== null && ucl > upper)) {
        add('VK014', 'WARN', pid, 'control limits lie outside the spec limits');
      }
      for (const [key, spec] of [['lsl', lower], ['usl', upper]]) {
        if (has(item, key) && (spec === null || Math.abs(item[key] - spec) > 1e-9)) {
          add('VK016', 'ERROR', pid, `${key} ${num(item[key])} in the capability file differs from `
            + `limits.csv ${key === 'lsl' ? 'lower' : 'upper'} ${spec === null ? '(blank)' : num(spec)}`);
        }
      }
    }
    if (item.n < 30) add('VK015', 'WARN', pid, `n = ${item.n} is below 30`);
    if (Array.isArray(item.rules_fired) && item.rules_fired.length > 0) {
      add('VK017', 'WARN', pid, 'control chart rules fired: ' + item.rules_fired.map(String).join(', '));
    }
    const expected = expectedCpk(item, limit);
    if (expected !== null && Math.abs(item.cpk - expected) > 0.01) {
      add('VK018', 'WARN', pid, `reported cpk ${num(item.cpk)} differs from calculated ${expected.toFixed(3)}`);
    }
  }
  return sortFindings([...found.values()]);
}

function merge(list, extra) {
  return sortFindings([...list, ...extra]);
}

// One text line per characteristic.
function lines(items) {
  const rows = [['param_id', 'n', 'mean', 'sigma_within', 'cpk']];
  for (const i of items) rows.push([i.param_id, String(i.n), num(i.mean), num(i.sigma_within), num(i.cpk)]);
  const widths = [0, 1, 2, 3, 4].map((c) => Math.max(...rows.map((r) => r[c].length)));
  return rows.map((r) => r.map((cell, c) => cell.padEnd(widths[c])).join('  ').trimEnd());
}

module.exports = { CPK_MIN_DEFAULT, loadCapability, findCapability, merge, lines };
