/**
 * POST /api/assist — planning assistant conversation.
 *
 * Security: same layer as /api/ideas (415, 413, 422, 429, generic errors).
 */
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { assist } from '@/lib/server/assist-service';
import { log } from '@/lib/server/logger';
import { generateRequestId } from '@/lib/server/request-id';
import { enforceRateLimit, jsonResponse, methodNotAllowed, readJsonBody } from '@/lib/server/http';
import { ASSIST_BODY_MAX_BYTES } from '@/lib/constants';

export const runtime = 'nodejs';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = generateRequestId();
  const start = Date.now();

  const rateLimited = enforceRateLimit(request, requestId, '/api/assist', start);
  if (rateLimited) return rateLimited;

  const parsed = await readJsonBody(request, requestId, ASSIST_BODY_MAX_BYTES);
  if (!parsed.ok) return parsed.response;

  try {
    const { response, source } = await assist(parsed.body);

    log('info', {
      requestId,
      route: '/api/assist',
      status: 200,
      latencyMs: Date.now() - start,
      aiOutcome: source === 'ai' ? 'success' : 'fallback',
    });

    return jsonResponse({ ...response, source }, requestId, 200);
  } catch (err) {
    if (err instanceof ZodError) {
      return jsonResponse({ error: 'Invalid request data.' }, requestId, 422);
    }
    log('error', { requestId, route: '/api/assist', status: 500, latencyMs: Date.now() - start });
    return jsonResponse({ error: 'An unexpected error occurred.' }, requestId, 500);
  }
}

export async function GET(): Promise<NextResponse> {
  return methodNotAllowed(generateRequestId());
}
