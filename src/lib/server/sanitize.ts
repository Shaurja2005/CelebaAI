/**
 * Input sanitizer and AI output guardrail layer.
 *
 * Implements PROMPT_CONTRACTS.md §4:
 * - Input sanitization: NFKC normalize, strip control/zero-width/bidi chars,
 *   neutralize delimiter tags, collapse whitespace, truncate.
 * - Output guard: detect canary tokens, URLs, emails, phone numbers,
 *   currency amounts, and exact price claims.
 *
 * Used SERVER-SIDE on inputs before prompt assembly and on LLM output after zod parsing.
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

/** Control, zero-width, and bidi override characters. */
const UNSAFE_CHARS_PATTERN =
  /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

/** Delimiter tags used in prompt templates (prevent tag-breakout injection). */
const DELIMITER_TAG_PATTERN =
  /<\s*\/?\s*(?:user_input|plan_context|conversation|event_facts|avoid_repeating)\s*>/gi;

/**
 * Sanitizes untrusted user text before embedding in an AI prompt.
 * Applies NFKC normalization, strips control/zero-width/bidi characters,
 * neutralizes prompt delimiter tags, collapses whitespace, and truncates.
 */
export function sanitizeUserInput(text: string, maxLen: number): string {
  return text
    .normalize('NFKC')
    .replace(UNSAFE_CHARS_PATTERN, '')
    .replace(DELIMITER_TAG_PATTERN, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Checks whether LLM output contains the canary token (prompt injection signal).
 * Returns true if the canary is found (output should be discarded).
 */
export function hasCanary(text: string): boolean {
  return text.includes(PROMPT_CANARY);
}

/**
 * Returns true if text contains any prohibited output (canary, URL, email, phone, or currency amount).
 * Used by the output guard to reject unsafe model responses.
 */
export function containsProhibitedOutput(text: string): boolean {
  if (hasCanary(text)) return true;
  if (new RegExp(URL_PATTERN.source, 'i').test(text)) return true;
  if (new RegExp(BARE_DOMAIN_PATTERN.source, 'i').test(text)) return true;
  if (new RegExp(EMAIL_PATTERN.source).test(text)) return true;
  if (new RegExp(PHONE_PATTERN.source).test(text)) return true;
  if (new RegExp(CURRENCY_AMOUNT_PATTERN.source, 'i').test(text)) return true;
  if (new RegExp(EXACT_PRICE_PATTERN.source, 'i').test(text)) return true;
  return false;
}

/**
 * Recursively checks that all string fields in a parsed AI response pass the output guard.
 */
export function isOutputSafe(value: unknown): boolean {
  if (typeof value === 'string') {
    return !containsProhibitedOutput(value);
  }
  if (Array.isArray(value)) {
    return value.every(isOutputSafe);
  }
  if (value !== null && typeof value === 'object') {
    return Object.values(value).every(isOutputSafe);
  }
  return true;
}

/**
 * Strips prohibited content from a single text field.
 * Applied to individual string fields when scrubbing instead of rejecting.
 */
export function sanitizeText(text: string): string {
  return text
    .replace(UNSAFE_CHARS_PATTERN, '')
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
