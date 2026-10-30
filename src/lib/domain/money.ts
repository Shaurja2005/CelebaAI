/**
 * Money utilities — all amounts in integer minor units.
 *
 * Why minor units? Avoids floating-point rounding errors in budget math.
 * Minor-unit exponent is 2 for all supported currencies (100 subunits per major unit).
 */
import type { CurrencyCode } from './types';

/** Number of minor units per major unit for all supported currencies. */
const MINOR_FACTOR = 100 as const;

/** Maximum allowed total budget in major units (1 billion). */
const MAX_MAJOR_UNITS = 1_000_000_000 as const;

/**
 * Converts a major-unit amount to minor units (integer).
 * Rejects NaN, Infinity, negative values, amounts with > 2 decimal places,
 * and values above MAX_MAJOR_UNITS.
 */
export function toMinor(major: number, _currency: CurrencyCode): number {
  if (!isFinite(major) || isNaN(major)) {
    throw new RangeError(`Invalid major-unit amount: ${major}`);
  }
  if (major < 0) {
    throw new RangeError(`Amount cannot be negative: ${major}`);
  }
  if (major > MAX_MAJOR_UNITS) {
    throw new RangeError(`Amount exceeds maximum (${MAX_MAJOR_UNITS}): ${major}`);
  }
  // Reject more than 2 decimal places
  const decimals = (major.toString().split('.')[1] ?? '').length;
  if (decimals > 2) {
    throw new RangeError(`Amount has more than 2 decimal places: ${major}`);
  }
  return Math.round(major * MINOR_FACTOR);
}

/**
 * Converts minor units back to major units (floating point).
 */
export function fromMinor(minor: number, _currency: CurrencyCode): number {
  return minor / MINOR_FACTOR;
}

/**
 * Formats a minor-unit amount for display using Intl.NumberFormat.
 * Uses the browser/Node locale if none is provided.
 */
export function formatMoney(
  minor: number,
  currency: CurrencyCode,
  locale?: string,
): string {
  const major = fromMinor(minor, currency);
  return new Intl.NumberFormat(locale ?? undefined, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(major);
}

/**
 * Distributes `totalMinor` among `weights` using the largest-remainder method.
 * Result always sums exactly to `totalMinor`.
 * All weights must be non-negative; at least one must be positive.
 * Deterministic tie-break by index.
 */
export function distribute(totalMinor: number, weights: number[]): number[] {
  if (weights.length === 0) return [];
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) {
    throw new RangeError('Sum of weights must be positive');
  }

  // Initial floor allocation
  const exact = weights.map((w) => (w / total) * totalMinor);
  const floors = exact.map((e) => Math.floor(e));
  const remainders = exact.map((e, i) => e - (floors[i] ?? 0));
  let distributed = floors.reduce((a, b) => a + b, 0);
  const remaining = totalMinor - distributed;

  // Allocate remaining units to the largest remainders (tie-break: lower index first)
  const order = remainders
    .map((r, i) => ({ r, i }))
    .sort((a, b) => b.r - a.r || a.i - b.i)
    .map((x) => x.i);

  const result = [...floors];
  for (let k = 0; k < remaining; k++) {
    const idx = order[k];
    if (idx !== undefined) {
      result[idx] = (result[idx] ?? 0) + 1;
      distributed++;
    }
  }

  return result;
}
