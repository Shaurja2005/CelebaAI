/**
 * Tests for date utilities — covers leap years, DST boundaries, month ends.
 */
import { describe, it, expect } from 'vitest';
import {
  parseISODate,
  parseDateUnsafe,
  addDays,
  daysBetween,
  todayLocalISO,
  tsToISO,
  isLeapYear,
  clampDateToFloor,
} from '@/lib/domain/dates';

describe('parseISODate', () => {
  it('parses a valid date', () => {
    const ts = parseISODate('2026-06-15');
    expect(ts).toBe(Date.UTC(2026, 5, 15));
    expect(parseDateUnsafe('2026-06-15')).toBe(ts);
  });

  it('accepts leap day 2028-02-29', () => {
    expect(() => parseISODate('2028-02-29')).not.toThrow();
  });

  it('rejects non-leap day 2027-02-29', () => {
    expect(() => parseISODate('2027-02-29')).toThrow(RangeError);
  });

  it('rejects 2026-02-30', () => {
    expect(() => parseISODate('2026-02-30')).toThrow(RangeError);
  });

  it('rejects invalid month 2026-13-01', () => {
    expect(() => parseISODate('2026-13-01')).toThrow(RangeError);
  });

  it('rejects short year format 26-1-1', () => {
    expect(() => parseISODate('26-1-1')).toThrow(RangeError);
  });

  it('rejects timestamp strings', () => {
    expect(() => parseISODate('2026-06-15T10:00:00Z')).toThrow(RangeError);
  });

  it('rejects plain text', () => {
    expect(() => parseISODate('not-a-date')).toThrow(RangeError);
  });

  it('rejects month 0', () => {
    expect(() => parseISODate('2026-00-01')).toThrow(RangeError);
  });
});

describe('isLeapYear', () => {
  it('2000 is a leap year', () => expect(isLeapYear(2000)).toBe(true));
  it('1900 is not a leap year', () => expect(isLeapYear(1900)).toBe(false));
  it('2028 is a leap year', () => expect(isLeapYear(2028)).toBe(true));
  it('2026 is not a leap year', () => expect(isLeapYear(2026)).toBe(false));
});

describe('addDays', () => {
  it('adds 1 day across a month boundary', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
  });

  it('adds 1 day across a year boundary', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('handles leap day correctly', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('crosses leap day correctly', () => {
    expect(addDays('2028-02-28', 2)).toBe('2028-03-01');
  });

  it('adds 0 days returns same date', () => {
    expect(addDays('2026-06-15', 0)).toBe('2026-06-15');
  });

  it('subtracts days with negative value', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  // DST boundary in US (spring forward: 2026-03-08)
  it('crosses US DST spring-forward correctly (exact day steps)', () => {
    expect(addDays('2026-03-07', 1)).toBe('2026-03-08');
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
  });

  // DST boundary in EU (autumn back: 2026-10-25)
  it('crosses EU DST fall-back correctly (exact day steps)', () => {
    expect(addDays('2026-10-24', 1)).toBe('2026-10-25');
    expect(addDays('2026-10-25', 1)).toBe('2026-10-26');
  });
});

describe('daysBetween', () => {
  it('returns 0 for same date', () => {
    expect(daysBetween('2026-06-15', '2026-06-15')).toBe(0);
  });

  it('returns positive for b > a', () => {
    expect(daysBetween('2026-06-01', '2026-06-10')).toBe(9);
  });

  it('returns negative for b < a', () => {
    expect(daysBetween('2026-06-10', '2026-06-01')).toBe(-9);
  });

  it('counts correctly across a year', () => {
    expect(daysBetween('2026-01-01', '2027-01-01')).toBe(365);
  });

  it('counts leap year days correctly', () => {
    expect(daysBetween('2028-01-01', '2029-01-01')).toBe(366);
  });
});

describe('todayLocalISO', () => {
  it('returns a YYYY-MM-DD string', () => {
    const result = todayLocalISO(new Date());
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('uses local getters, not UTC', () => {
    // Create a Date that is in a new day locally but still in previous day UTC
    // (e.g., 00:30 IST = 19:00 UTC previous day)
    const d = new Date(2026, 0, 1, 0, 30, 0); // Jan 1 00:30 local
    const result = todayLocalISO(d);
    expect(result.startsWith('2026-01-01')).toBe(true);
  });
});

describe('tsToISO', () => {
  it('converts UTC timestamp back to YYYY-MM-DD', () => {
    const ts = Date.UTC(2026, 5, 15);
    expect(tsToISO(ts)).toBe('2026-06-15');
  });
});

describe('clampDateToFloor', () => {
  it('returns the date if it is on or after the floor', () => {
    expect(clampDateToFloor('2026-06-15', '2026-06-10')).toBe('2026-06-15');
    expect(clampDateToFloor('2026-06-10', '2026-06-10')).toBe('2026-06-10');
  });

  it('returns the floor if the date is before it', () => {
    expect(clampDateToFloor('2026-06-05', '2026-06-10')).toBe('2026-06-10');
  });
});
