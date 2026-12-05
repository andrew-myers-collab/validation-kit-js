#!/usr/bin/env node
'use strict';
const { main, stdio } = require('../src/cli');

// A closed pipe (for example "| head") is not an error of this tool.
process.stdout.on('error', (error) => {
  if (error.code !== 'EPIPE') throw error;
});
process.exitCode = main(process.argv.slice(2), stdio());
