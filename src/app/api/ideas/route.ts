/**
 * POST /api/ideas — generates event ideas.
 *
 * Security:
 * - Content-Type enforced (415)
 * - Body-size limit enforced (413)
 * - zod validation on input (422)
 * - Rate limited per IP (429 + Retry-After)
 * - Generic error messages to client; no stack traces or internal details
 */
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { generateIdeas } from '@/lib/server/ideas-service';
import { log } from '@/lib/server/logger';
import { generateRequestId } from '@/lib/server/request-id';
import { enforceRateLimit, jsonResponse, methodNotAllowed, readJsonBody } from '@/lib/server/http';
import { IDEAS_BODY_MAX_BYTES } from '@/lib/constants';

export const runtime = 'nodejs';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = generateRequestId();
  const start = Date.now();

  const rateLimited = enforceRateLimit(request, requestId, '/api/ideas', start);
  if (rateLimited) return rateLimited;

  const parsed = await readJsonBody(request, requestId, IDEAS_BODY_MAX_BYTES);
  if (!parsed.ok) return parsed.response;

  try {
    const { ideas, source } = await generateIdeas(parsed.body);

    log('info', {
      requestId,
      route: '/api/ideas',
      status: 200,
      latencyMs: Date.now() - start,
      aiOutcome: source === 'ai' ? 'success' : 'fallback',
    });

    return jsonResponse(
      {
        ideas,
        source,
        aiUnavailable: source === 'curated',
      },
      requestId,
      200,
    );
  } catch (err) {
    if (err instanceof ZodError) {
      return jsonResponse({ error: 'Invalid request data.' }, requestId, 422);
    }
    log('error', { requestId, route: '/api/ideas', status: 500, latencyMs: Date.now() - start });
    return jsonResponse({ error: 'An unexpected error occurred.' }, requestId, 500);
  }
}

export async function GET(): Promise<NextResponse> {
  return methodNotAllowed(generateRequestId());
}
