'use strict';
// A usage or input-file problem. The CLI exits with code 2.
class InputError extends Error {}
// A bad value in a calculation. The CLI also exits with code 2.
class ValueError extends Error {}

module.exports = { InputError, ValueError };
