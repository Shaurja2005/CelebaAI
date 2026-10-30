/**
 * POST /api/ideas — generates event ideas.
 *
 * Security:
 * - Body-size limit enforced
 * - zod validation on input
 * - Rate limited per IP
 * - Generic error messages to client
 * - No stack traces or internal details in responses
 */
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { generateIdeas } from '@/lib/server/ideas-service';
import { checkRateLimit, retryAfterSeconds } from '@/lib/server/rate-limit';
import { log } from '@/lib/server/logger';
import { generateRequestId } from '@/lib/server/request-id';
import { getEnv } from '@/lib/server/env';
import { IDEAS_BODY_MAX_BYTES } from '@/lib/constants';

export const runtime = 'nodejs';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = generateRequestId();
  const start = Date.now();

  // Rate limiting
  const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const maxPerMin = getEnv().RATE_LIMIT_PER_MIN;
  if (!checkRateLimit(clientIp, maxPerMin)) {
    const retryAfter = retryAfterSeconds(clientIp);
    log('warn', { requestId, route: '/api/ideas', status: 429, latencyMs: Date.now() - start });
    return NextResponse.json(
      { error: 'Too many requests. Please wait before trying again.' },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } },
    );
  }

  // Body size limit
  const contentLength = request.headers.get('content-length');
  if (contentLength && parseInt(contentLength, 10) > IDEAS_BODY_MAX_BYTES) {
    return NextResponse.json({ error: 'Request body too large.' }, { status: 413 });
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > IDEAS_BODY_MAX_BYTES) {
      return NextResponse.json({ error: 'Request body too large.' }, { status: 413 });
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  try {
    const { ideas, source, aiError } = await generateIdeas(body);

    log('info', {
      requestId,
      route: '/api/ideas',
      status: 200,
      latencyMs: Date.now() - start,
      aiOutcome: source === 'ai' ? 'success' : 'fallback',
    });

    return NextResponse.json({
      ideas,
      source,
      aiUnavailable: source === 'curated',
      ...(aiError && { _debug: process.env['NODE_ENV'] === 'development' ? aiError : undefined }),
    });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json({ error: 'Invalid request data.' }, { status: 422 });
    }
    log('error', { requestId, route: '/api/ideas', status: 500, latencyMs: Date.now() - start });
    return NextResponse.json({ error: 'An unexpected error occurred.' }, { status: 500 });
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ error: 'Method not allowed.' }, { status: 405 });
}
