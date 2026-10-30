/**
 * POST /api/assist — planning assistant conversation.
 *
 * Security: same layer as /api/ideas.
 */
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { assist } from '@/lib/server/assist-service';
import { checkRateLimit, retryAfterSeconds } from '@/lib/server/rate-limit';
import { log } from '@/lib/server/logger';
import { generateRequestId } from '@/lib/server/request-id';
import { getEnv } from '@/lib/server/env';
import { ASSIST_BODY_MAX_BYTES } from '@/lib/constants';

export const runtime = 'nodejs';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = generateRequestId();
  const start = Date.now();

  const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const maxPerMin = getEnv().RATE_LIMIT_PER_MIN;
  if (!checkRateLimit(clientIp, maxPerMin)) {
    const retryAfter = retryAfterSeconds(clientIp);
    log('warn', { requestId, route: '/api/assist', status: 429, latencyMs: Date.now() - start });
    return NextResponse.json(
      { error: 'Too many requests. Please wait before trying again.' },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } },
    );
  }

  const contentLength = request.headers.get('content-length');
  if (contentLength && parseInt(contentLength, 10) > ASSIST_BODY_MAX_BYTES) {
    return NextResponse.json({ error: 'Request body too large.' }, { status: 413 });
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > ASSIST_BODY_MAX_BYTES) {
      return NextResponse.json({ error: 'Request body too large.' }, { status: 413 });
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  try {
    const { response, source } = await assist(body);

    log('info', {
      requestId,
      route: '/api/assist',
      status: 200,
      latencyMs: Date.now() - start,
      aiOutcome: source === 'ai' ? 'success' : 'fallback',
    });

    return NextResponse.json({ ...response, source });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json({ error: 'Invalid request data.' }, { status: 422 });
    }
    log('error', { requestId, route: '/api/assist', status: 500, latencyMs: Date.now() - start });
    return NextResponse.json({ error: 'An unexpected error occurred.' }, { status: 500 });
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ error: 'Method not allowed.' }, { status: 405 });
}
