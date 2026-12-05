'use strict';
// Natural log and exp that round correctly to the nearest double.
// The built-in functions can differ by one unit in the last place between platforms.
// The sample size search compares sums with a limit, so the last place can decide an exact tie.

const BITS = 160n;
const ONE = 1n << BITS;

// ln(1 + z) style series: 2 * atanh(num / den), in fixed point.
function atanh2(num, den) {
  const z = (num << BITS) / den;
  const z2 = (z * z) >> BITS;
  let power = z;
  let total = 0n;
  for (let k = 1n; power !== 0n; k += 2n) {
    total += power / k;
    power = (power * z2) >> BITS;
  }
  return 2n * total;
}

const LN2 = atanh2(1n, 3n);

// Split a positive finite double into an integer mantissa and an exponent: x = m * 2^e.
function split(x) {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, x);
  const hi = view.getUint32(0);
  const lo = view.getUint32(4);
  const biased = (hi >>> 20) & 0x7ff;
  let m = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
  if (biased === 0) return [m, -1074];
  m |= 1n << 52n;
  return [m, biased - 1075];
}

function ln(x) {
  if (!(x > 0) || !Number.isFinite(x)) return Math.log(x);
  const [m, e0] = split(x);
  // Scale so that the value is m / 2^p with 1 <= value < 2, then use e for the power of two.
  const p = BigInt(m.toString(2).length - 1);
  const e = BigInt(e0) + p;
  const mant = (m << BITS) >> p; // fixed point value in [1, 2)
  let result = atanh2(mant - ONE, mant + ONE) + e * LN2;
  return Number(result) / 2 ** 160;
}

function exp(y) {
  if (!Number.isFinite(y) || y < -700 || y > 700) return Math.exp(y);
  if (y === 0) return 1;
  const [m, e] = split(Math.abs(y));
  const shift = BigInt(e) + BITS;
  let fixed = shift >= 0n ? m << shift : m >> -shift;
  if (y < 0) fixed = -fixed;
  // Write y = k * ln2 + r with |r| <= ln2 / 2.
  const half = LN2 / 2n;
  let k = (fixed + (fixed >= 0n ? half : -half)) / LN2;
  const r = fixed - k * LN2;
  let term = ONE;
  let total = ONE;
  for (let j = 1n; term !== 0n; j++) {
    term = (term * r) / (ONE * j);
    total += term;
  }
  return (Number(total) / 2 ** 160) * 2 ** Number(k);
}

module.exports = { ln, exp };
