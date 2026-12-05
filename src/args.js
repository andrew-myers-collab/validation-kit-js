'use strict';
// A small option parser with the behavior that the CLI needs: long options, unique prefixes,
// --name=value, choices, and typed values.
const { parseFloatText, parseIntText, isIsoDate } = require('./pyfmt');

class UsageError extends Error {}
class HelpRequest extends Error {}

const NEGATIVE_NUMBER = /^-(\d+|\d*\.\d+)$/;

// An argument that starts a new option (not a value).
function looksLikeOption(arg) {
  return arg.startsWith('-') && arg.length > 1 && !NEGATIVE_NUMBER.test(arg) && !arg.includes(' ');
}

function convert(option, text) {
  const label = `argument ${option.flag}`;
  let value = text;
  if (option.type === 'float') {
    value = parseFloatText(text);
    if (value === null) throw new UsageError(`${label}: invalid float value: '${text}'`);
  } else if (option.type === 'int') {
    value = parseIntText(text);
    if (value === null) throw new UsageError(`${label}: invalid int value: '${text}'`);
  } else if (option.type === 'date') {
    if (!isIsoDate(text)) throw new UsageError(`${label}: bad date '${text}', use YYYY-MM-DD`);
  }
  if (option.choices && !option.choices.includes(value)) {
    throw new UsageError(`${label}: invalid choice: '${text}' (choose from ${option.choices.map((c) => `'${c}'`).join(', ')})`);
  }
  return value;
}

// spec: {options: [{flag, dest, type, choices, required, default, bool}], positionals: [{dest}]}
function parseArgs(spec, argv) {
  const result = {};
  for (const option of spec.options) if (option.default !== undefined) result[option.dest] = option.default;
  const positionals = [];
  const unknown = [];
  let rest = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (rest || !looksLikeOption(arg)) {
      positionals.push(arg);
      continue;
    }
    if (arg === '--') {
      rest = true;
      continue;
    }
    if (arg === '-h' || arg === '--help') throw new HelpRequest();
    if (!arg.startsWith('--')) {
      unknown.push(arg);
      continue;
    }
    const eq = arg.indexOf('=');
    const name = eq < 0 ? arg : arg.slice(0, eq);
    let matches = spec.options.filter((o) => o.flag === name);
    if (matches.length === 0) matches = spec.options.filter((o) => o.flag.startsWith(name));
    if (matches.length === 0 && '--help'.startsWith(name) && name.length > 2) throw new HelpRequest();
    if (matches.length > 1) throw new UsageError(`ambiguous option: ${name} could match ${matches.map((o) => o.flag).join(', ')}`);
    if (matches.length === 0) {
      unknown.push(arg);
      continue;
    }
    const option = matches[0];
    if (option.bool) {
      if (eq >= 0) throw new UsageError(`argument ${option.flag}: ignored explicit argument '${arg.slice(eq + 1)}'`);
      result[option.dest] = true;
      continue;
    }
    let text;
    if (eq >= 0) {
      text = arg.slice(eq + 1);
    } else if (i + 1 < argv.length && !looksLikeOption(argv[i + 1])) {
      text = argv[++i];
    } else {
      throw new UsageError(`argument ${option.flag}: expected one argument`);
    }
    result[option.dest] = convert(option, text);
  }

  const needed = spec.positionals || [];
  if (positionals.length < needed.length) {
    throw new UsageError(`the following arguments are required: ${needed.slice(positionals.length).map((p) => p.dest).join(', ')}`);
  }
  needed.forEach((p, i) => {
    result[p.dest] = positionals[i];
  });
  unknown.push(...positionals.slice(needed.length));
  const missing = spec.options.filter((o) => o.required && result[o.dest] === undefined);
  if (missing.length > 0) throw new UsageError(`the following arguments are required: ${missing.map((o) => o.flag).join(', ')}`);
  if (unknown.length > 0) throw new UsageError(`unrecognized arguments: ${unknown.join(' ')}`);
  return result;
}

module.exports = { parseArgs, UsageError, HelpRequest };
