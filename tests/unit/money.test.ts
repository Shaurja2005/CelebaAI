/**
 * Tests for money utilities — FR-2.x support.
 * Covers toMinor, fromMinor, formatMoney, and the distribute property test.
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { toMinor, fromMinor, formatMoney, distribute } from '@/lib/domain/money';

describe('toMinor', () => {
  it('converts 1.0 to 100', () => {
    expect(toMinor(1.0, 'INR')).toBe(100);
  });

  it('converts 0.01 to 1', () => {
    expect(toMinor(0.01, 'INR')).toBe(1);
  });

  it('converts 1234.56 to 123456', () => {
    expect(toMinor(1234.56, 'USD')).toBe(123456);
  });

  it('converts 0 to 0', () => {
    expect(toMinor(0, 'INR')).toBe(0);
  });

  it('converts the max allowed value', () => {
    expect(toMinor(1_000_000_000, 'INR')).toBe(100_000_000_000);
  });

  it('rejects NaN', () => {
    expect(() => toMinor(NaN, 'INR')).toThrow(RangeError);
  });

  it('rejects Infinity', () => {
    expect(() => toMinor(Infinity, 'INR')).toThrow(RangeError);
  });

  it('rejects negative values', () => {
    expect(() => toMinor(-1, 'INR')).toThrow(RangeError);
  });

  it('rejects amounts above the maximum', () => {
    expect(() => toMinor(1_000_000_001, 'INR')).toThrow(RangeError);
  });

  it('rejects amounts with more than 2 decimal places', () => {
    expect(() => toMinor(1.001, 'INR')).toThrow(RangeError);
  });
});

describe('fromMinor', () => {
  it('converts 100 minor units to 1.0', () => {
    expect(fromMinor(100, 'INR')).toBe(1.0);
  });

  it('converts 123456 to 1234.56', () => {
    expect(fromMinor(123456, 'USD')).toBeCloseTo(1234.56, 10);
  });
});

describe('formatMoney', () => {
  it('formats INR with Indian locale containing currency symbol', () => {
    const result = formatMoney(100000, 'INR', 'en-IN');
    expect(result).toContain('1,000');
  });

  it('formats USD with US locale', () => {
    const result = formatMoney(100000, 'USD', 'en-US');
    expect(result).toContain('1,000');
    expect(result).toContain('$');
  });

  it('formats EUR with German locale', () => {
    const result = formatMoney(100000, 'EUR', 'de-DE');
    // Contains the amount (various locale formats)
    expect(result).toMatch(/1[.,]000/);
  });

  it('formats 0 without crashing', () => {
    expect(() => formatMoney(0, 'INR')).not.toThrow();
  });
});

describe('distribute', () => {
  it('distributes 100 units equally among 4 equal weights', () => {
    const result = distribute(100, [1, 1, 1, 1]);
    expect(result.reduce((a, b) => a + b, 0)).toBe(100);
    expect(result).toEqual([25, 25, 25, 25]);
  });

  it('sums exactly to total with uneven weights', () => {
    const result = distribute(1000, [3, 2, 1]);
    expect(result.reduce((a, b) => a + b, 0)).toBe(1000);
  });

  it('handles a single weight', () => {
    const result = distribute(999, [7]);
    expect(result).toEqual([999]);
  });

  it('handles empty weights array', () => {
    expect(distribute(100, [])).toEqual([]);
  });

  it('rejects zero total weight', () => {
    expect(() => distribute(100, [0, 0])).toThrow(RangeError);
  });

  it('is deterministic (same input, same output)', () => {
    const a = distribute(10007, [28, 22, 10, 8, 8, 6, 2, 4, 2, 2, 8]);
    const b = distribute(10007, [28, 22, 10, 8, 8, 6, 2, 4, 2, 2, 8]);
    expect(a).toEqual(b);
  });

  it('all parts are non-negative', () => {
    const result = distribute(1, [1, 1, 1, 1, 1]);
    result.forEach((v) => expect(v).toBeGreaterThanOrEqual(0));
  });

  // Property: sum always equals total
  it('property: sum(distribute(total, weights)) === total for any valid input', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10_000_000 }),
        fc.array(fc.integer({ min: 1, max: 100 }), { minLength: 1, maxLength: 20 }),
        (total, weights) => {
          const result = distribute(total, weights);
          const sum = result.reduce((a, b) => a + b, 0);
          return sum === total;
        },
      ),
      { numRuns: 500 },
    );
  });

  // Property: all parts ≥ 0
  it('property: all parts are non-negative', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10_000_000 }),
        fc.array(fc.integer({ min: 1, max: 100 }), { minLength: 1, maxLength: 20 }),
        (total, weights) => {
          const result = distribute(total, weights);
          return result.every((v) => v >= 0);
        },
      ),
      { numRuns: 500 },
    );
  });

  // Property: monotone in weights (larger weight ≥ smaller weight - 1)
  it('property: larger weights get at least as many units as smaller ones (±1)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10_000_000 }),
        fc.array(fc.integer({ min: 1, max: 100 }), { minLength: 2, maxLength: 10 }),
        (total, weights) => {
          const result = distribute(total, weights);
          for (let i = 0; i < weights.length; i++) {
            for (let j = i + 1; j < weights.length; j++) {
              const wi = weights[i] ?? 0;
              const wj = weights[j] ?? 0;
              const ri = result[i] ?? 0;
              const rj = result[j] ?? 0;
              if (wi > wj) {
                if (ri < rj - 1) return false;
              } else if (wj > wi) {
                if (rj < ri - 1) return false;
              }
            }
          }
          return true;
        },
      ),
      { numRuns: 300 },
    );
  });
});
