/**
 * Output guard regex patterns — shared between tests and the guard module.
 * These are exported from here so tests can reuse the same patterns
 * used in the actual guard.
 */

/** URL pattern — matches http/https URLs and www. prefixes and common TLDs. */
export const URL_REGEX =
  /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|io|in|co|app|dev|xyz)\b/i;

/** Email pattern */
export const EMAIL_REGEX = /[^\s@]+@[^\s@]+\.[^\s@]+/;

/** Phone-like digit run pattern */
export const PHONE_REGEX = /(?:\+?\d[\s().-]?){8,}/;

/** Currency amounts with symbols or codes */
export const CURRENCY_REGEX =
  /[₹$€£]\s?\d|\b\d[\d,.]*\s?(?:inr|usd|eur|gbp|aud|cad|sgd|aed|rs\.?|rupees?|dollars?)\b/i;

/** Canary token pattern */
export const CANARY_REGEX = /JASHN-CANARY-7f3a/;
