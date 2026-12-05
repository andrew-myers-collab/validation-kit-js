'use strict';
// Small helpers that give the same text and order as the original tool.

function cmp(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

// Format a finite number like the 15 digit general format: 150, 0.1, 1e-05.
function num(x) {
  if (x === 0) return Object.is(x, -0) ? '-0' : '0';
  const [mant, expText] = x.toExponential(14).split('e');
  const exp = Number(expText);
  if (exp < -4 || exp >= 15) {
    const m = mant.replace(/0+$/, '').replace(/\.$/, '');
    const digits = String(Math.abs(exp)).padStart(2, '0');
    return `${m}e${exp < 0 ? '-' : '+'}${digits}`;
  }
  const s = x.toPrecision(15);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}

// Quote a string for a message: 'text', or "text" when it holds a single quote.
function quote(text) {
  let q = "'";
  if (text.includes("'") && !text.includes('"')) q = '"';
  let body = text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
  if (q === "'") body = body.replace(/'/g, "\\'");
  body = body.replace(/[\x00-\x1f\x7f]/g, (c) => '\\x' + c.charCodeAt(0).toString(16).padStart(2, '0'));
  return q + body + q;
}

const FLOAT_RE = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;
const INT_RE = /^[+-]?\d+$/;

// Return a number, or null when the text is not a plain decimal number.
function parseFloatText(text) {
  const t = text.trim();
  return FLOAT_RE.test(t) ? Number(t) : null;
}

function parseIntText(text) {
  const t = text.trim();
  return INT_RE.test(t) ? Number(t) : null;
}

// True for a real calendar date written YYYY-MM-DD.
function isIsoDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 1 || mo < 1 || mo > 12 || d < 1) return false;
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1];
  return d <= days;
}

// Natural order: "R10" sorts after "R9".
function naturalKey(text) {
  return text.split(/(\d+)/).map((part, i) => (i % 2 === 1 ? BigInt(part) : part));
}

function compareKeys(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] < b[i]) return -1;
    if (a[i] > b[i]) return 1;
  }
  return a.length - b.length;
}

function naturalCompare(a, b) {
  return compareKeys(naturalKey(a), naturalKey(b));
}

function jsonString(text) {
  return JSON.stringify(text).replace(/[^\x20-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

function jsonNumber(x) {
  return String(x).replace(/e-(\d)$/, 'e-0$1');
}

// JSON text with sorted keys and a two-space indent, ASCII only, one final newline.
function dumps(value) {
  const write = (v, indent) => {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'number') return jsonNumber(v);
    if (typeof v === 'string') return jsonString(v);
    const pad = '  '.repeat(indent + 1);
    const end = '  '.repeat(indent);
    if (Array.isArray(v)) {
      if (v.length === 0) return '[]';
      return '[\n' + v.map((item) => pad + write(item, indent + 1)).join(',\n') + '\n' + end + ']';
    }
    const keys = Object.keys(v).sort(cmp);
    if (keys.length === 0) return '{}';
    return '{\n' + keys.map((k) => pad + jsonString(k) + ': ' + write(v[k], indent + 1)).join(',\n') + '\n' + end + '}';
  };
  return write(value, 0) + '\n';
}

// Align columns with spaces. The header is the first row. Trailing spaces go away.
function textTable(columns, rows) {
  const table = [columns, ...rows.map((row) => columns.map((c) => String(row[c])))];
  const widths = columns.map((_, i) => Math.max(...table.map((line) => line[i].length)));
  return table.map((line) => line.map((cell, i) => cell.padEnd(widths[i])).join('  ').trimEnd()).join('\n');
}

function markdownTable(columns, rows) {
  const cell = (v) => String(v).replace(/\|/g, '\\|');
  const lines = ['| ' + columns.join(' | ') + ' |', '|' + '---|'.repeat(columns.length)];
  for (const row of rows) lines.push('| ' + columns.map((c) => cell(row[c])).join(' | ') + ' |');
  return lines.join('\n') + '\n';
}

module.exports = {
  cmp, num, quote, parseFloatText, parseIntText, isIsoDate, naturalCompare, dumps, textTable, markdownTable,
};
