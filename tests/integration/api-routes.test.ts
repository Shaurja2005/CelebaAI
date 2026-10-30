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
async function callIdeasRoute(body: unknown): Promise<{ status: number; data: unknown }> {
  const { POST } = await import('@/app/api/ideas/route');
  const request = new Request('http://localhost/api/ideas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const res = await POST(request as Parameters<typeof POST>[0]);
  return { status: res.status, data: await res.json() };
}

async function callAssistRoute(body: unknown): Promise<{ status: number; data: unknown }> {
  const { POST } = await import('@/app/api/assist/route');
  const request = new Request('http://localhost/api/assist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const res = await POST(request as Parameters<typeof POST>[0]);
  return { status: res.status, data: await res.json() };
}

const VALID_IDEAS_BODY = {
  brief: makeWeddingBrief({ eventDate: addDays(FIXED_TODAY, 180) }),
  count: 6,
};

const validPlan = createPlan(makeWeddingBrief({ eventDate: addDays(FIXED_TODAY, 180) }), FIXED_NOW, makeIdGen());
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
    const { POST } = await import('@/app/api/ideas/route');
    const req = new Request('http://localhost/api/ideas', {
      method: 'POST',
      body: 'not-json',
    });
    const res = await POST(req as Parameters<typeof POST>[0]);
    expect(res.status).toBe(400);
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
    vi.mocked(generateText).mockResolvedValueOnce({ text: 'Here are some ideas for you!', cached: false });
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
    const { POST } = await import('@/app/api/assist/route');
    const req = new Request('http://localhost/api/assist', {
      method: 'POST',
      body: 'not-json',
    });
    const res = await POST(req as Parameters<typeof POST>[0]);
    expect(res.status).toBe(400);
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
    const data = await res.json() as { status: string; aiConfigured: boolean };
    expect(data.status).toBe('ok');
    expect(typeof data.aiConfigured).toBe('boolean');
  });
});

