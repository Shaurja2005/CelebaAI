/**
 * AI output sanitizer and guardrail layer.
 *
 * Implemented requirements (FR-7.x, PROMPT_CONTRACTS.md):
 * - Canary token detection: discard output if canary appears in LLM response
 * - URL stripping from text
 * - Phone number stripping
 * - Currency amount stripping
 * - LLM text rendered as plain text only (no HTML)
 *
 * This module is used SERVER-SIDE on raw LLM text BEFORE zod parsing.
 */
import { PROMPT_CANARY } from '../constants';

/** URL pattern — strips http/https/www links */
const URL_PATTERN = /\b(?:https?:\/\/|www\.)\S+/gi;

/** Bare domain pattern — strips common TLDs without protocol */
const BARE_DOMAIN_PATTERN = /\b[a-z0-9-]+\.(?:com|net|org|io|in|co|app|dev|xyz)\b/gi;

/** Email pattern */
const EMAIL_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/g;

/** Phone-like digit sequences (8+ digits with optional separators) */
const PHONE_PATTERN = /(?:\+?\d[\s().-]?){8,}/g;

/** Named vendor mentions (look for branded/trademark patterns with TM, R symbols) */
const TRADEMARK_PATTERN = /\S+[™®]\S*/g;

/** Currency amount patterns — removes specific numeric amounts */
const CURRENCY_AMOUNT_PATTERN =
  /[₹$€£]\s?\d[\d,.]*|\b\d[\d,.]*\s?(?:inr|usd|eur|gbp|aud|cad|sgd|aed|rs\.?|rupees?|dollars?|euros?|pounds?)\b/gi;

/** Exact price claim pattern — e.g. "costs 50,000" */
const EXACT_PRICE_PATTERN = /\bcosts?\s+\d[\d,.]*\b/gi;

/**
 * Checks whether LLM output contains the canary token (prompt injection signal).
 * Returns true if the canary is found (output should be discarded).
 */
export function hasCanary(text: string): boolean {
  return text.includes(PROMPT_CANARY);
}

/**
 * Strips prohibited content from a single text field.
 * Applied to individual string fields of the parsed LLM response.
 */
export function sanitizeText(text: string): string {
  return text
    .replace(EMAIL_PATTERN, '[email removed]')
    .replace(URL_PATTERN, '[link removed]')
    .replace(BARE_DOMAIN_PATTERN, '[link removed]')
    .replace(PHONE_PATTERN, '[phone removed]')
    .replace(TRADEMARK_PATTERN, (m) => m.replace(/[™®]/g, '').trim())
    .replace(CURRENCY_AMOUNT_PATTERN, '[amount removed]')
    .replace(EXACT_PRICE_PATTERN, 'varies in cost')
    .trim();
}

/**
 * Recursively sanitizes all string fields in a plain object or array.
 * Non-string scalars (numbers, booleans) pass through unchanged.
 * Applied AFTER zod parsing to sanitize only the whitelisted fields.
 */
export function sanitizeDeep<T>(value: T): T {
  if (typeof value === 'string') {
    return sanitizeText(value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeDeep) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      result[k] = sanitizeDeep(v);
    }
    return result as T;
  }
  return value;
}
