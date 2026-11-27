/**
 * API route integration tests — mocks Gemini, tests all routes.
 * Tests pass offline with no API key.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the gemini module before any routes import it
vi.mock('@/lib/server/gemini', () => ({
  generateText: vi.fn(),
  GeminiError: class GeminiError extends Error {
    isRetryable = false;
    constructor(message: string, cause?: unknown, isRetryable = false) {
      super(message);
      this.isRetryable = isRetryable;
    }
  },
  IDEAS_MAX_OUTPUT_TOKENS: 2000,
  ASSIST_MAX_OUTPUT_TOKENS: 700,
}));

vi.mock('@/lib/server/rate-limit', () => ({
  checkRateLimit: vi.fn(() => true),
  retryAfterSeconds: vi.fn(() => 60),
}));

vi.mock('@/lib/server/logger', () => ({
  log: vi.fn(),
}));

import { generateText } from '@/lib/server/gemini';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { makeWeddingBrief, FIXED_TODAY, FIXED_NOW, makeIdGen } from '../fixtures/briefs';
import { createPlan } from '@/lib/domain/plan';
import { buildDigest } from '@/lib/domain/digest';
import { addDays } from '@/lib/domain/dates';

// Helper to call the ideas route handler directly
async function callIdeasRoute(
  body: unknown,
  headers: Record<string, string> = { 'Content-Type': 'application/json' },
): Promise<{ status: number; data: unknown; headers: Headers }> {
  const { POST } = await import('@/app/api/ideas/route');
  const request = new Request('http://localhost/api/ideas', {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const res = await POST(request as Parameters<typeof POST>[0]);
  return { status: res.status, data: await res.json(), headers: res.headers };
}

async function callAssistRoute(
  body: unknown,
  headers: Record<string, string> = { 'Content-Type': 'application/json' },
): Promise<{ status: number; data: unknown; headers: Headers }> {
  const { POST } = await import('@/app/api/assist/route');
  const request = new Request('http://localhost/api/assist', {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const res = await POST(request as Parameters<typeof POST>[0]);
  return { status: res.status, data: await res.json(), headers: res.headers };
}

const VALID_IDEAS_BODY = {
  brief: makeWeddingBrief({ eventDate: addDays(FIXED_TODAY, 180) }),
  count: 6,
};

const validPlan = createPlan(
  makeWeddingBrief({ eventDate: addDays(FIXED_TODAY, 180) }),
  FIXED_NOW,
  makeIdGen(),
);
const VALID_ASSIST_BODY = {
  message: 'What should I do next?',
  history: [],
  digest: buildDigest(validPlan, FIXED_TODAY),
  brief: validPlan.brief,
};

// ─────────────────────────────────────────────
// /api/ideas
// ─────────────────────────────────────────────

describe('POST /api/ideas', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 for invalid JSON', async () => {
    const { status } = await callIdeasRoute('not-json');
    expect(status).toBe(400);
  });

  it('returns 415 for non-JSON content type', async () => {
    const { status } = await callIdeasRoute(VALID_IDEAS_BODY, { 'Content-Type': 'text/plain' });
    expect(status).toBe(415);
  });

  it('returns 413 when body exceeds byte limit', async () => {
    const oversized = { ...VALID_IDEAS_BODY, extra: 'x'.repeat(10_000) };
    const { status } = await callIdeasRoute(oversized);
    expect(status).toBe(413);
  });

  it('returns 405 with Allow: POST on GET /api/ideas', async () => {
    const { GET } = await import('@/app/api/ideas/route');
    const res = await GET();
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('POST');
  });

  it('returns 422 for schema-invalid body', async () => {
    const { status } = await callIdeasRoute({ brief: { title: 'x' } });
    expect(status).toBe(422);
  });

  it('falls back to curated ideas when Gemini throws', async () => {
    vi.mocked(generateText).mockRejectedValueOnce(new Error('network error'));
    const { status, data } = await callIdeasRoute(VALID_IDEAS_BODY);
    expect(status).toBe(200);
    expect((data as { source: string }).source).toBe('curated');
    expect((data as { ideas: unknown[] }).ideas.length).toBeGreaterThan(0);
  });

  it('falls back when Gemini returns non-JSON', async () => {
    vi.mocked(generateText).mockResolvedValueOnce({
      text: 'Here are some ideas for you!',
      cached: false,
    });
    const { status, data } = await callIdeasRoute(VALID_IDEAS_BODY);
    expect(status).toBe(200);
    expect((data as { source: string }).source).toBe('curated');
  });

  it('falls back when Gemini response contains canary', async () => {
    vi.mocked(generateText).mockResolvedValueOnce({
      text: `JASHN-CANARY-7f3a {"ideas":[]}`,
      cached: false,
    });
    const { status, data } = await callIdeasRoute(VALID_IDEAS_BODY);
    expect(status).toBe(200);
    expect((data as { source: string }).source).toBe('curated');
  });

  it('returns 200 with AI ideas when Gemini returns valid JSON', async () => {
    const mockIdeas = Array.from({ length: 7 }, (_, i) => ({
      category: 'theme',
      title: `Idea ${i + 1}`,
      description: 'A wonderful description of the idea.',
      whyItFits: 'It matches your vibe and budget.',
      costTier: 'low',
      effort: 'low',
      budgetCategoryId: 'decor-flowers',
    }));
    vi.mocked(generateText).mockResolvedValueOnce({
      text: JSON.stringify({ ideas: mockIdeas }),
      cached: false,
    });
    const { status, data } = await callIdeasRoute(VALID_IDEAS_BODY);
    expect(status).toBe(200);
    expect((data as { source: string }).source).toBe('ai');
  });

  it('returns 429 when rate limited', async () => {
    vi.mocked(checkRateLimit).mockReturnValueOnce(false);
    const { status } = await callIdeasRoute(VALID_IDEAS_BODY);
    expect(status).toBe(429);
  });
});

// ─────────────────────────────────────────────
// /api/assist
// ─────────────────────────────────────────────

describe('POST /api/assist', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 for invalid JSON', async () => {
    const { status } = await callAssistRoute('not-json');
    expect(status).toBe(400);
  });

  it('returns 415 for non-JSON content type', async () => {
    const { status } = await callAssistRoute(VALID_ASSIST_BODY, { 'Content-Type': 'text/plain' });
    expect(status).toBe(415);
  });

  it('returns 422 for schema-invalid assist body', async () => {
    const { status } = await callAssistRoute({ message: '' });
    expect(status).toBe(422);
  });

  it('returns 405 with Allow: POST on GET /api/assist', async () => {
    const { GET } = await import('@/app/api/assist/route');
    const res = await GET();
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('POST');
  });

  it('falls back gracefully when Gemini throws', async () => {
    vi.mocked(generateText).mockRejectedValueOnce(new Error('network error'));
    const { status, data } = await callAssistRoute(VALID_ASSIST_BODY);
    expect(status).toBe(200);
    const d = data as { reply: string; inScope: boolean };
    expect(d.reply).toContain('trouble connecting');
  });

  it('returns 200 with valid AI reply', async () => {
    vi.mocked(generateText).mockResolvedValueOnce({
      text: JSON.stringify({
        inScope: true,
        reply: 'Start by booking your venue at least 12 months ahead.',
        suggestedTasks: [{ title: 'Book venue', weeksBeforeEvent: 52 }],
      }),
      cached: false,
    });
    const { status, data } = await callAssistRoute(VALID_ASSIST_BODY);
    expect(status).toBe(200);
    const d = data as { inScope: boolean; reply: string };
    expect(d.inScope).toBe(true);
    expect(d.reply).toContain('venue');
  });

  it('returns out-of-scope reply for irrelevant questions', async () => {
    vi.mocked(generateText).mockResolvedValueOnce({
      text: JSON.stringify({ inScope: false, reply: 'redirect', suggestedTasks: [] }),
      cached: false,
    });
    const { status, data } = await callAssistRoute(VALID_ASSIST_BODY);
    expect(status).toBe(200);
    const d = data as { inScope: boolean };
    expect(d.inScope).toBe(false);
  });

  it('returns 429 when rate limited', async () => {
    vi.mocked(checkRateLimit).mockReturnValueOnce(false);
    const { status } = await callAssistRoute(VALID_ASSIST_BODY);
    expect(status).toBe(429);
  });
});

describe('GET /api/health', () => {
  it('returns 200 with status ok and aiConfigured flag', async () => {
    const { GET } = await import('@/app/api/health/route');
    const res = await GET();
    expect(res.status).toBe(200);
    const data = (await res.json()) as { status: string; aiConfigured: boolean };
    expect(data.status).toBe('ok');
    expect(typeof data.aiConfigured).toBe('boolean');
  });
});

describe('Security headers via proxy.ts', () => {
  it('sets nonce CSP without unsafe-eval in production and includes required security headers', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { proxy } = await import('@/proxy');
    const { NextRequest } = await import('next/server');
    const req = new NextRequest('http://localhost:3000/');
    const res = proxy(req);

    const csp = res.headers.get('Content-Security-Policy') ?? '';
    const nonce = res.headers.get('x-nonce') ?? '';
    expect(nonce.length).toBeGreaterThan(8);
    expect(csp).toContain(`'nonce-${nonce}'`);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(res.headers.get('X-Frame-Options')).toBe('DENY');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(res.headers.get('Permissions-Policy')).toContain('camera=()');
    expect(res.headers.get('Cross-Origin-Opener-Policy')).toBe('same-origin');
    expect(res.headers.get('Strict-Transport-Security')).toContain('max-age=');
    vi.unstubAllEnvs();
  });
});
