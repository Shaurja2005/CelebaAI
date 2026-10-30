/**
 * Token-bucket rate limiter for AI routes.
 *
 * Per-instance in-memory limiting. Not distributed — Cloud Run max-instances=3
 * bounds total abuse. See DECISIONS.md for rationale.
 *
 * Token bucket: each client key gets `maxPerMin` tokens, refilled once per minute.
 * Evicts oldest keys when the map exceeds MAX_KEYS.
 */
import { RATE_LIMIT_MAX_KEYS } from '../constants';

interface Bucket {
  tokens: number;
  lastRefill: number;
}

/** Token bucket state per client key. */
const buckets = new Map<string, Bucket>();

/**
 * Checks if the request is within the rate limit.
 * Returns true (allowed) or false (rate limited).
 *
 * @param key - Client identifier (IP address or 'unknown')
 * @param maxPerMin - Maximum allowed requests per minute
 */
export function checkRateLimit(key: string, maxPerMin: number): boolean {
  const now = Date.now();
  const windowMs = 60_000;

  evictIfNeeded();

  let bucket = buckets.get(key);
  if (!bucket) {
    bucket = { tokens: maxPerMin, lastRefill: now };
    buckets.set(key, bucket);
  }

  // Refill tokens if a minute has passed
  const elapsed = now - bucket.lastRefill;
  if (elapsed >= windowMs) {
    bucket.tokens = maxPerMin;
    bucket.lastRefill = now;
  }

  if (bucket.tokens <= 0) return false;

  bucket.tokens -= 1;
  return true;
}

/** Returns seconds until next refill for Retry-After header. */
export function retryAfterSeconds(key: string): number {
  const bucket = buckets.get(key);
  if (!bucket) return 60;
  const elapsed = Date.now() - bucket.lastRefill;
  return Math.max(1, Math.ceil((60_000 - elapsed) / 1000));
}

/** Evicts oldest entries when map exceeds capacity. */
function evictIfNeeded(): void {
  if (buckets.size < RATE_LIMIT_MAX_KEYS) return;
  // Evict 10% of oldest (by insertion order)
  const evictCount = Math.ceil(RATE_LIMIT_MAX_KEYS * 0.1);
  let count = 0;
  for (const key of buckets.keys()) {
    buckets.delete(key);
    if (++count >= evictCount) break;
  }
}

/** Clears all buckets (for testing only). */
export function _clearBuckets(): void {
  buckets.clear();
}
