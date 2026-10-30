/**
 * Date utilities — date-only strings only.
 *
 * All dates in the domain are 'YYYY-MM-DD' strings to avoid timezone bugs.
 * UTC arithmetic is used throughout; the only local-time operation is todayLocalISO.
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses a 'YYYY-MM-DD' string and returns a UTC timestamp (ms since epoch).
 * Throws if the string is malformed or the date is invalid (e.g. 2026-02-30).
 */
export function parseISODate(dateStr: string): number {
  const m = DATE_RE.exec(dateStr);
  if (!m) {
    throw new RangeError(`Invalid date string (expected YYYY-MM-DD): "${dateStr}"`);
  }
  const year = parseInt(m[1] ?? '0', 10);
  const month = parseInt(m[2] ?? '0', 10);
  const day = parseInt(m[3] ?? '0', 10);

  // Month must be 1–12
  if (month < 1 || month > 12) {
    throw new RangeError(`Invalid month ${month} in date "${dateStr}"`);
  }
  // Day must be valid for the month
  const maxDay = daysInMonth(year, month);
  if (day < 1 || day > maxDay) {
    throw new RangeError(`Invalid day ${day} for month ${month} in date "${dateStr}"`);
  }

  return Date.UTC(year, month - 1, day);
}

/**
 * Returns a UTC timestamp for a date string without throwing.
 * Used in sorting where validation has already occurred.
 */
export function parseDateUnsafe(dateStr: string): number {
  return parseISODate(dateStr);
}

/** Returns the number of days in a given month (1–12) for a year. */
function daysInMonth(year: number, month: number): number {
  // Using Date.UTC day 0 of the next month gives the last day of this month
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Returns true if the given year is a leap year.
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Adds `days` to a 'YYYY-MM-DD' string using UTC arithmetic.
 * Handles month ends, year boundaries, and leap years correctly.
 */
export function addDays(dateStr: string, days: number): string {
  const ts = parseISODate(dateStr);
  const newTs = ts + days * 86_400_000;
  return tsToISO(newTs);
}

/**
 * Returns the number of days between two date strings (b - a).
 * Positive if b is after a.
 */
export function daysBetween(a: string, b: string): number {
  const tsA = parseISODate(a);
  const tsB = parseISODate(b);
  return Math.round((tsB - tsA) / 86_400_000);
}

/**
 * Converts a UTC timestamp to a 'YYYY-MM-DD' string.
 */
export function tsToISO(ts: number): string {
  const d = new Date(ts);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Returns today's date as 'YYYY-MM-DD' using local time getters.
 * This is the ONE place where local time is used — because "today" for the user
 * is in their local timezone, not UTC.
 * The `now` parameter is injected for testability.
 */
export function todayLocalISO(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns true if `dateStr` is strictly before `today` (both YYYY-MM-DD).
 */
export function isBeforeToday(dateStr: string, today: string): boolean {
  return daysBetween(today, dateStr) < 0;
}

/**
 * Clamps `dateStr` so it is not before `floor`. Returns `floor` if earlier.
 */
export function clampDateToFloor(dateStr: string, floor: string): string {
  return isBeforeToday(dateStr, floor) ? floor : dateStr;
}
