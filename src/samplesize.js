'use strict';
// Success-run sample size (zero failures and c failures).
const fs = require('node:fs');
const { InputError, ValueError } = require('./errors');
const { RISKS } = require('./inputs');
const { ln, exp } = require('./mathx');

// Example defaults only. These are not regulatory values. Set your own in a risk table file.
const DEFAULT_RISK_TABLE = {
  high: { confidence: 0.95, reliability: 0.99 },
  medium: { confidence: 0.95, reliability: 0.95 },
  low: { confidence: 0.9, reliability: 0.9 },
};
const MAX_N = 100000;

function check(confidence, reliability, failures = 0) {
  for (const [name, value] of [['confidence', confidence], ['reliability', reliability]]) {
    if (!(value > 0 && value < 1)) throw new ValueError(`${name} must be in (0,1), got ${value}`);
  }
  if (failures < 0) throw new ValueError(`failures must be >= 0, got ${failures}`);
}

// Rule 1: n = ceil(ln(1-C) / ln(R)), quotient rounded to 9 decimals first.
function zeroFailureN(confidence, reliability) {
  check(confidence, reliability);
  const quotient = ln(1 - confidence) / ln(reliability);
  return Math.ceil(Number(quotient.toFixed(9))) + 0;
}

// Natural log of a positive BigInt, also when it is larger than the largest float.
function logBig(value) {
  const asFloat = Number(value);
  if (Number.isFinite(asFloat)) return ln(asFloat);
  const bits = value.toString(2).length;
  const top = Number(value >> BigInt(bits - 53)) / 2 ** 53;
  return ln(top) + Math.LN2 * bits;
}

// Add floats with compensation, so the sum does not depend on the order of small terms.
function compensatedSum(values) {
  let total = 0;
  let carry = 0;
  for (const x of values) {
    const t = total + x;
    carry += Math.abs(total) >= Math.abs(x) ? (total - t) + x : (x - t) + total;
    total = t;
  }
  return carry !== 0 && Number.isFinite(carry) ? total + carry : total;
}

// Binomial probability of c or fewer failures in n samples. Terms use logs, so n can be large.
function probAtMost(n, c, reliability) {
  if (c > n) throw new ValueError('math domain error');
  const logQ = ln(1 - reliability);
  const logR = ln(reliability);
  const terms = [];
  let comb = 1n;
  for (let i = 0; i <= c; i++) {
    if (i > 0) comb = (comb * BigInt(n - i + 1)) / BigInt(i);
    terms.push(exp(logBig(comb) + i * logQ + (n - i) * logR));
  }
  return compensatedSum(terms);
}

// Rule 2: smallest n >= c+1 with P(X <= c) <= 1 - C. Throw ValueError when n > MAX_N.
function successRunN(confidence, reliability, failures = 0) {
  check(confidence, reliability, failures);
  let n = zeroFailureN(confidence, reliability);
  if (failures > 0) {
    const alpha = 1 - confidence;
    let low = Math.max(n, failures + 1);
    let high = MAX_N;
    if (probAtMost(high, failures, reliability) > alpha) {
      n = MAX_N + 1;
    } else {
      // P(X <= c) falls as n rises, so a binary search finds the smallest n.
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (probAtMost(mid, failures, reliability) <= alpha) high = mid;
        else low = mid + 1;
      }
      n = low;
    }
  }
  if (n > MAX_N) throw new ValueError(`sample size exceeds ${MAX_N}`);
  return n;
}

// Convert a JSON value like float() does. Return NaN when it is not a number.
function toFloat(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'string' && /^\s*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?\s*$/.test(value)) return Number(value);
  return NaN;
}

// Return the default table, or read and check a JSON risk table file.
function loadRiskTable(path = null) {
  if (path === null || path === undefined) return DEFAULT_RISK_TABLE;
  let table;
  try {
    table = JSON.parse(fs.readFileSync(path, 'utf-8').replace(/^﻿/, ''));
  } catch (error) {
    throw new InputError(`${path}: cannot read risk table: ${error.message}`);
  }
  if (table === null || typeof table !== 'object' || Array.isArray(table)) {
    throw new InputError(`${path}: risk table must be a JSON object`);
  }
  for (const level of RISKS) {
    const entry = table[level];
    try {
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) throw new ValueError('entry must be an object');
      const confidence = toFloat(entry.confidence);
      const reliability = toFloat(entry.reliability);
      if (Number.isNaN(confidence) || Number.isNaN(reliability)) throw new ValueError('confidence and reliability must be numbers');
      check(confidence, reliability);
    } catch (error) {
      if (error instanceof ValueError) throw new InputError(`${path}: bad entry for ${JSON.stringify(level)}: ${error.message}`);
      throw error;
    }
  }
  return table;
}

module.exports = { DEFAULT_RISK_TABLE, MAX_N, zeroFailureN, successRunN, loadRiskTable, toFloat };
