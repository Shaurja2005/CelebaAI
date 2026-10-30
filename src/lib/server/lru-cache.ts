/**
 * LRU cache with TTL for AI response caching.
 * Size-bounded to prevent memory exhaustion.
 */
import { AI_CACHE_MAX_SIZE, AI_CACHE_TTL_MS } from '../constants';

interface CacheEntry<V> {
  value: V;
  expiresAt: number;
}

/**
 * Generic LRU cache with TTL.
 * Evicts least-recently-used entries when capacity is reached.
 */
export class LruCache<K, V> {
  private readonly capacity: number;
  private readonly ttlMs: number;
  /** Map preserves insertion order; we move accessed items to the end. */
  private readonly store = new Map<K, CacheEntry<V>>();

  constructor(capacity: number = AI_CACHE_MAX_SIZE, ttlMs: number = AI_CACHE_TTL_MS) {
    this.capacity = capacity;
    this.ttlMs = ttlMs;
  }

  /**
   * Returns the cached value for the key, or undefined if expired/missing.
   * Moves the key to most-recently-used position.
   */
  get(key: K): V | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    // Move to most-recently-used
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  /**
   * Sets a value with the configured TTL.
   * Evicts the least-recently-used entry if at capacity.
   */
  set(key: K, value: V): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.capacity) {
      // Evict LRU (first key in insertion order)
      const lruKey = this.store.keys().next().value;
      if (lruKey !== undefined) this.store.delete(lruKey);
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  /** Returns the number of entries (including potentially expired ones). */
  get size(): number {
    return this.store.size;
  }

  /** Clears all entries. */
  clear(): void {
    this.store.clear();
  }
}
