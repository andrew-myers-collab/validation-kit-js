'use strict';
// A small CSV reader and writer. It follows the rules of the common CSV module of Python.

const NEWLINE = new Set(['\n', '\r']);

// Return a list of {fields, line}. line is the number of the last line of the record.
function parseCsv(text) {
  const records = [];
  let fields = [];
  let field = '';
  let state = 'start'; // start, sfield, field, quoted, quote
  let lines = 0;

  const finish = () => {
    records.push({ fields, line: lines });
    fields = [];
    field = '';
    state = 'start';
  };
  const save = () => {
    fields.push(field);
    field = '';
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (state === 'quoted') {
      if (c === '"') state = 'quote';
      else field += c;
      if (c === '\n' || (c === '\r' && text[i + 1] !== '\n')) lines++;
      continue;
    }
    if (NEWLINE.has(c)) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      lines++;
      if (state !== 'start') save();
      finish();
      continue;
    }
    if (state === 'start') state = 'sfield';
    if (state === 'sfield') {
      if (c === '"') state = 'quoted';
      else if (c === ',') save();
      else {
        field = c;
        state = 'field';
      }
    } else if (state === 'field') {
      if (c === ',') {
        save();
        state = 'sfield';
      } else field += c;
    } else if (state === 'quote') {
      if (c === '"') {
        field += '"';
        state = 'quoted';
      } else if (c === ',') {
        save();
        state = 'sfield';
      } else {
        field += c;
        state = 'field';
      }
    }
  }
  if (state !== 'start') {
    save();
    lines++;
    finish();
  }
  return records;
}

function csvField(value) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

// Write a header and rows (objects) with \n line ends.
function formatCsv(columns, rows) {
  const lines = [columns.join(',')];
  for (const row of rows) lines.push(columns.map((c) => csvField(row[c])).join(','));
  return lines.join('\n') + '\n';
}

module.exports = { parseCsv, formatCsv };
