import { NextResponse } from 'next/server';
import { isAiConfigured } from '@/lib/server/env';

export const runtime = 'nodejs';

/**
 * GET /api/health — health check endpoint for Cloud Run and monitoring.
 * Returns 200 { status: 'ok', aiConfigured: boolean }.
 * Exposes no secrets or internal configuration.
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json(
    {
      status: 'ok',
      aiConfigured: isAiConfigured(),
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    },
  );
}
