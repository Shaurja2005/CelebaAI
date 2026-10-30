/**
 * Server-layer unit tests: sanitize, rate-limit, LRU cache, env.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { hasCanary, sanitizeText, sanitizeDeep } from '@/lib/server/sanitize';
import { checkRateLimit, retryAfterSeconds, _clearBuckets } from '@/lib/server/rate-limit';
import { LruCache } from '@/lib/server/lru-cache';
import { getEnv, _resetEnvCache } from '@/lib/server/env';
import { PROMPT_CANARY } from '@/lib/constants';

// ─────────────────────────────────────────────
// Sanitize
// ─────────────────────────────────────────────

describe('hasCanary', () => {
  it('returns true when text contains the canary token', () => {
    expect(hasCanary(`some text ${PROMPT_CANARY} here`)).toBe(true);
  });

  it('returns false when text does not contain the canary', () => {
    expect(hasCanary('some normal text')).toBe(false);
  });
});

describe('sanitizeText', () => {
  it('strips http URLs', () => {
    const result = sanitizeText('Check out http://example.com for details');
    expect(result).not.toContain('http://');
    expect(result).toContain('[link removed]');
  });

  it('strips https URLs', () => {
    const result = sanitizeText('Visit https://vendor.com/pricing today');
    expect(result).not.toContain('vendor.com');
  });

  it('strips bare domain names with common TLDs', () => {
    const result = sanitizeText('go to myvendor.com for info');
    expect(result).not.toContain('myvendor.com');
  });

  it('strips email addresses', () => {
    const result = sanitizeText('Email us at hello@vendor.com');
    expect(result).toContain('[email removed]');
  });

  it('strips phone-like sequences', () => {
    const result = sanitizeText('Call +91 98765 43210 for quotes');
    expect(result).toContain('[phone removed]');
  });

  it('strips currency amounts with symbols', () => {
    const result = sanitizeText('This costs ₹50,000 per person');
    expect(result).toContain('[amount removed]');
  });

  it('strips "costs X" pattern', () => {
    const result = sanitizeText('The venue costs 200,000 total');
    expect(result).not.toContain('costs 200,000');
  });

  it('leaves plain text unchanged', () => {
    const text = 'A rustic floral arch with seasonal blooms creates a stunning focal point.';
    expect(sanitizeText(text)).toBe(text);
  });
});

describe('sanitizeDeep', () => {
  it('sanitizes nested string fields', () => {
    const input = {
      title: 'Good title',
      sub: { url: 'Visit https://example.com here' },
    };
    const result = sanitizeDeep(input);
    expect((result.sub as { url: string }).url).toContain('[link removed]');
  });

  it('leaves numbers untouched', () => {
    const result = sanitizeDeep({ count: 42, rate: 0.9 });
    expect(result.count).toBe(42);
    expect(result.rate).toBe(0.9);
  });

  it('sanitizes strings inside arrays', () => {
    const result = sanitizeDeep(['good', 'call 9876543210 now']);
    expect(result[1]).toContain('[phone removed]');
  });
});

// ─────────────────────────────────────────────
// Rate limiter
// ─────────────────────────────────────────────

describe('checkRateLimit', () => {
  beforeEach(() => _clearBuckets());

  it('allows requests within limit', () => {
    expect(checkRateLimit('ip-1', 5)).toBe(true);
    expect(checkRateLimit('ip-1', 5)).toBe(true);
  });

  it('blocks after limit is exhausted', () => {
    for (let i = 0; i < 3; i++) checkRateLimit('ip-2', 3);
    expect(checkRateLimit('ip-2', 3)).toBe(false);
  });

  it('different keys are independent', () => {
    for (let i = 0; i < 3; i++) checkRateLimit('ip-3', 3);
    expect(checkRateLimit('ip-4', 3)).toBe(true);
  });

  it('retryAfterSeconds returns positive integer when limited', () => {
    for (let i = 0; i < 2; i++) checkRateLimit('ip-5', 2);
    checkRateLimit('ip-5', 2); // exhausted
    const retry = retryAfterSeconds('ip-5');
    expect(retry).toBeGreaterThanOrEqual(1);
    expect(Number.isInteger(retry)).toBe(true);
  });

  it('refills after 1 minute (using fake timers)', () => {
    vi.useFakeTimers();
    for (let i = 0; i < 2; i++) checkRateLimit('ip-6', 2);
    expect(checkRateLimit('ip-6', 2)).toBe(false);
    vi.advanceTimersByTime(61_000); // advance past 1 minute
    expect(checkRateLimit('ip-6', 2)).toBe(true);
    vi.useRealTimers();
  });
});

// ─────────────────────────────────────────────
// LRU Cache
// ─────────────────────────────────────────────

describe('LruCache', () => {
  it('returns undefined for missing key', () => {
    const cache = new LruCache<string, string>(10, 60_000);
    expect(cache.get('missing')).toBeUndefined();
  });

  it('returns value after set', () => {
    const cache = new LruCache<string, string>(10, 60_000);
    cache.set('k', 'v');
    expect(cache.get('k')).toBe('v');
  });

  it('evicts LRU when capacity exceeded', () => {
    const cache = new LruCache<string, string>(3, 60_000);
    cache.set('a', '1');
    cache.set('b', '2');
    cache.set('c', '3');
    cache.get('a'); // access 'a' so 'b' becomes LRU
    cache.set('d', '4'); // evicts 'b'
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe('1');
    expect(cache.get('d')).toBe('4');
  });

  it('returns undefined after TTL expires', () => {
    vi.useFakeTimers();
    const cache = new LruCache<string, string>(10, 1_000);
    cache.set('k', 'v');
    vi.advanceTimersByTime(1_001);
    expect(cache.get('k')).toBeUndefined();
    vi.useRealTimers();
  });

  it('updates existing key without growing size', () => {
    const cache = new LruCache<string, string>(10, 60_000);
    cache.set('k', 'v1');
    cache.set('k', 'v2');
    expect(cache.size).toBe(1);
    expect(cache.get('k')).toBe('v2');
  });

  it('clear empties the cache', () => {
    const cache = new LruCache<string, string>(10, 60_000);
    cache.set('a', '1');
    cache.clear();
    expect(cache.size).toBe(0);
  });
});

// ─────────────────────────────────────────────
// Env config
// ─────────────────────────────────────────────

describe('getEnv', () => {
  afterEach(() => _resetEnvCache());

  it('returns defaults when optional vars are absent', () => {
    const orig = process.env['GEMINI_MODEL'];
    delete process.env['GEMINI_MODEL'];
    _resetEnvCache();
    const env = getEnv();
    expect(env.GEMINI_MODEL).toBe('gemini-2.0-flash');
    if (orig !== undefined) process.env['GEMINI_MODEL'] = orig;
  });

  it('caches after first call', () => {
    const e1 = getEnv();
    const e2 = getEnv();
    expect(e1).toBe(e2);
  });
});
