/**
 * Gemini AI client wrapper.
 *
 * Features:
 * - 15 s timeout with AbortSignal passed to SDK config
 * - Structured JSON output (responseMimeType: 'application/json')
 * - 1 retry with jitter on timeout / 429 / 5xx / network errors (never on 4xx)
 * - LRU cache for identical requests
 * - Always returns the raw text string; callers parse with zod
 * - Throws GeminiError on permanent failure
 */
import { GoogleGenAI } from '@google/genai';
import { getEnv } from './env';
import { LruCache } from './lru-cache';
import { AI_TIMEOUT_MS, IDEAS_MAX_OUTPUT_TOKENS, ASSIST_MAX_OUTPUT_TOKENS } from '../constants';

export class GeminiError extends Error {
  constructor(
    message: string,
    public readonly cause?: unknown,
    public readonly isRetryable = false,
  ) {
    super(message);
    this.name = 'GeminiError';
  }
}

/** Shared LRU cache keyed by prompt + systemInstruction + params. */
const responseCache = new LruCache<string, string>();

/** Gemini client singleton (lazily initialised). */
let _client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (_client) return _client;
  const env = getEnv();
  if (!env.AI_ENABLED || !env.GEMINI_API_KEY) {
    throw new GeminiError('Gemini AI is not configured or disabled', undefined, false);
  }
  _client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  return _client;
}

/**
 * Generates structured JSON text via Gemini with caching, timeout, and retry.
 *
 * @param prompt - The assembled user envelope (never log this)
 * @param maxOutputTokens - Token cap for the response
 * @param temperature - Sampling temperature (0–2)
 * @param systemInstruction - Optional system prompt instruction
 * @returns Raw text response from the model and cache hit flag
 */
export async function generateText(
  prompt: string,
  maxOutputTokens: number,
  temperature: number,
  systemInstruction?: string,
): Promise<{ text: string; cached: boolean }> {
  const cacheKey = `${maxOutputTokens}::${temperature}::${systemInstruction ?? ''}::${prompt}`;
  const cached = responseCache.get(cacheKey);
  if (cached !== undefined) {
    return { text: cached, cached: true };
  }

  const env = getEnv();
  const text = await callWithRetry(
    prompt,
    env.GEMINI_MODEL,
    maxOutputTokens,
    temperature,
    systemInstruction,
  );
  responseCache.set(cacheKey, text);
  return { text, cached: false };
}

/** Calls Gemini with timeout and up to 1 retry with jitter. */
async function callWithRetry(
  prompt: string,
  model: string,
  maxOutputTokens: number,
  temperature: number,
  systemInstruction?: string,
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) {
      const jitter = Math.random() * 500; // 0–500 ms jitter
      const delay = 300 + jitter; // 300–800 ms total
      await new Promise((r) => setTimeout(r, delay));
    }
    try {
      return await callOnce(prompt, model, maxOutputTokens, temperature, systemInstruction);
    } catch (err) {
      lastError = err;
      // Only retry on timeout/429/5xx/network errors; not on 4xx/auth errors
      if (err instanceof GeminiError && !err.isRetryable) {
        throw err;
      }
    }
  }
  throw new GeminiError('Gemini request failed after retry', lastError, false);
}

/** Calls Gemini once with a 15s AbortController timeout. */
async function callOnce(
  prompt: string,
  model: string,
  maxOutputTokens: number,
  temperature: number,
  systemInstruction?: string,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const client = getClient();
    const response = await client.models.generateContent({
      model,
      contents: prompt,
      config: {
        maxOutputTokens,
        temperature,
        responseMimeType: 'application/json',
        abortSignal: controller.signal,
        ...(systemInstruction ? { systemInstruction } : {}),
      },
    });

    const text = response.text ?? '';
    if (!text) {
      throw new GeminiError('Empty response from Gemini', undefined, false);
    }
    return text;
  } catch (err) {
    if (err instanceof GeminiError) throw err;
    if (controller.signal.aborted) {
      throw new GeminiError('Gemini request timed out', err, true);
    }
    const message = err instanceof Error ? err.message : String(err);
    const isRetryable =
      message.includes('network') ||
      message.includes('UNAVAILABLE') ||
      message.includes('429') ||
      message.includes('500') ||
      message.includes('502') ||
      message.includes('503') ||
      message.includes('504') ||
      message.includes('timeout');
    throw new GeminiError(`Gemini call failed: ${message}`, err, isRetryable);
  } finally {
    clearTimeout(timer);
  }
}

/** Clears the response cache (for testing only). */
export function _clearCache(): void {
  responseCache.clear();
}

/** Resets the client singleton (for testing only). */
export function _resetClient(): void {
  _client = null;
}

export { IDEAS_MAX_OUTPUT_TOKENS, ASSIST_MAX_OUTPUT_TOKENS };
