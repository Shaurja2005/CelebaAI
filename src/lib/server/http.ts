/**
 * Shared HTTP route helpers for AI API endpoints.
 * Enforces Content-Type (415), body-size limits (413), rate limiting (429),
 * Cache-Control: no-store, X-Request-Id, and generic error responses.
 */
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { checkRateLimit, retryAfterSeconds } from './rate-limit';
import { getEnv } from './env';
import { log } from './logger';

/** Builds standard security/caching headers for API responses. */
export function apiHeaders(
  requestId: string,
  extra?: Record<string, string>,
): Record<string, string> {
  return {
    'Cache-Control': 'no-store, max-age=0',
    'X-Request-Id': requestId,
    ...extra,
  };
}

/** Returns a JSON response with no-store cache control and X-Request-Id. */
export function jsonResponse(
  body: unknown,
  requestId: string,
  status = 200,
  extraHeaders?: Record<string, string>,
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: apiHeaders(requestId, extraHeaders),
  });
}

/** Extracts the client key from x-forwarded-for (first IP) or falls back to 'unknown'. */
export function getClientKey(request: NextRequest): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

/** Enforces per-IP rate limiting; returns a 429 NextResponse if exceeded, or null if allowed. */
export function enforceRateLimit(
  request: NextRequest,
  requestId: string,
  route: string,
  start: number,
): NextResponse | null {
  const clientIp = getClientKey(request);
  const maxPerMin = getEnv().RATE_LIMIT_PER_MIN;
  if (!checkRateLimit(clientIp, maxPerMin)) {
    const retryAfter = retryAfterSeconds(clientIp);
    log('warn', { requestId, route, status: 429, latencyMs: Date.now() - start });
    return jsonResponse(
      { error: 'Too many requests. Please wait before trying again.' },
      requestId,
      429,
      { 'Retry-After': String(retryAfter) },
    );
  }
  return null;
}

/**
 * Validates Content-Type (415), enforces body byte limit (413), and parses JSON (400).
 * Returns either `{ ok: true, body }` or `{ ok: false, response }`.
 */
export async function readJsonBody(
  request: NextRequest,
  requestId: string,
  maxBytes: number,
): Promise<{ ok: true; body: unknown } | { ok: false; response: NextResponse }> {
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Content-Type must be application/json.' }, requestId, 415),
    };
  }

  const contentLength = request.headers.get('content-length');
  if (contentLength && parseInt(contentLength, 10) > maxBytes) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Request body too large.' }, requestId, 413),
    };
  }

  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > maxBytes) {
      return {
        ok: false,
        response: jsonResponse({ error: 'Request body too large.' }, requestId, 413),
      };
    }
    return { ok: true, body: JSON.parse(text) };
  } catch {
    return {
      ok: false,
      response: jsonResponse({ error: 'Invalid JSON body.' }, requestId, 400),
    };
  }
}

/** Standard 405 Method Not Allowed response for POST-only endpoints. */
export function methodNotAllowed(requestId: string): NextResponse {
  return jsonResponse({ error: 'Method not allowed.' }, requestId, 405, { Allow: 'POST' });
}
