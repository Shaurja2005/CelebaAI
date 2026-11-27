/**
 * Ideas prompt builder and AI service.
 * Assembles the ideas prompt per PROMPT_CONTRACTS.md and returns a validated IdeasResponse.
 */
import { IdeasRequestSchema, IdeasResponseSchema } from '../domain/schemas';
import type { Idea, BudgetCategoryId, EventBrief, RefineOption } from '../domain/types';
import { generateText, IDEAS_MAX_OUTPUT_TOKENS } from './gemini';
import { hasCanary, isOutputSafe, sanitizeDeep } from './sanitize';
import { buildIdeasPrompt, getValidCategoryIds, IDEAS_SYSTEM_PROMPT } from './prompts';
import { IDEAS_TEMPERATURE } from '../constants';
import { deriveBudgetTier } from '../data/budget-tiers';
import {
  WEDDING_FALLBACK_IDEAS,
  BIRTHDAY_FALLBACK_IDEAS,
  COMMUNITY_FALLBACK_IDEAS,
} from '../data/fallback-ideas';
import type { CuratedIdea } from '../data/fallback-ideas';

const REFINE_MATCHERS: Record<RefineOption, (idea: CuratedIdea<BudgetCategoryId>) => boolean> = {
  cheaper: (i) => i.costTier === 'low',
  'more-premium': (i) => i.costTier !== 'low',
  'more-traditional': (i) => i.vibes.includes('traditional'),
  'more-modern': (i) => i.vibes.includes('modern'),
  'more-eco-friendly': (i) => i.vibes.includes('eco-friendly'),
  'kid-friendly': (i) => i.vibes.includes('family-friendly'),
  'lower-effort': (i) => i.effort === 'low',
};

/** Scores a curated idea against brief venue, vibes, budget tier, and refine preference. */
function scoreCuratedIdea(
  idea: CuratedIdea<BudgetCategoryId>,
  brief: EventBrief,
  budgetTier: Idea['costTier'],
  refine?: RefineOption,
): number {
  let score = 0;
  if (idea.suitableVenue.includes(brief.venueType) || idea.suitableVenue.includes('either')) {
    score += 3;
  }
  score += brief.vibe.filter((v) => idea.vibes.includes(v)).length * 2;
  if (idea.costTier === budgetTier) score += 2;
  if (refine && REFINE_MATCHERS[refine](idea)) score += 3;
  return score;
}

/**
 * Returns personalized curated fallback ideas for the brief (when AI is unavailable or fails guards).
 * Filters/scores by venue type, vibe overlap, budget tier, and refine option, returning up to 8.
 */
export function getFallbackIdeas(brief: EventBrief, refine?: RefineOption, count = 8): Idea[] {
  let raw: readonly CuratedIdea<BudgetCategoryId>[];
  switch (brief.eventType) {
    case 'wedding':
      raw = WEDDING_FALLBACK_IDEAS as CuratedIdea<BudgetCategoryId>[];
      break;
    case 'birthday':
      raw = BIRTHDAY_FALLBACK_IDEAS as CuratedIdea<BudgetCategoryId>[];
      break;
    case 'community':
      raw = COMMUNITY_FALLBACK_IDEAS as CuratedIdea<BudgetCategoryId>[];
      break;
  }

  const budgetTier = deriveBudgetTier(brief.totalBudgetMinor, brief.guestCount, brief.currency);
  const scored = raw
    .map((idea, index) => ({
      idea,
      index,
      score: scoreCuratedIdea(idea, brief, budgetTier, refine),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, count);

  return scored.map(({ idea, index }) => ({
    id: `curated-${brief.eventType}-${index}`,
    category: idea.category,
    title: idea.title,
    description: idea.description,
    whyItFits: idea.whyItFits,
    costTier: idea.costTier,
    effort: idea.effort,
    budgetCategoryId: idea.budgetCategoryId,
    source: 'curated' as const,
  }));
}

/**
 * Generates ideas. Returns AI ideas or curated fallback with a flag.
 * Never throws on AI errors — always returns valid Idea[] with source indicator.
 */
export async function generateIdeas(rawReq: unknown): Promise<{
  ideas: Idea[];
  source: 'ai' | 'curated';
}> {
  const req = IdeasRequestSchema.parse(rawReq);
  const prompt = buildIdeasPrompt(req);
  const targetCount = req.count ?? 8;

  let rawText: string;
  try {
    const result = await generateText(
      prompt,
      IDEAS_MAX_OUTPUT_TOKENS,
      IDEAS_TEMPERATURE,
      IDEAS_SYSTEM_PROMPT,
    );
    rawText = result.text;
  } catch {
    return { ideas: getFallbackIdeas(req.brief, req.refine, targetCount), source: 'curated' };
  }

  // Canary check on raw output
  if (hasCanary(rawText)) {
    return { ideas: getFallbackIdeas(req.brief, req.refine, targetCount), source: 'curated' };
  }

  // Parse JSON (strip optional markdown fences if model included them)
  let parsed: unknown;
  try {
    const jsonText = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    parsed = JSON.parse(jsonText);
  } catch {
    return { ideas: getFallbackIdeas(req.brief, req.refine, targetCount), source: 'curated' };
  }

  // Validate with strict zod schema
  const validation = IdeasResponseSchema.safeParse(parsed);
  if (!validation.success) {
    return { ideas: getFallbackIdeas(req.brief, req.refine, targetCount), source: 'curated' };
  }

  // Domain check: every budgetCategoryId must be valid for this eventType
  const validCategories = new Set(getValidCategoryIds(req.brief.eventType));
  if (validation.data.ideas.some((idea) => !validCategories.has(idea.budgetCategoryId))) {
    return { ideas: getFallbackIdeas(req.brief, req.refine, targetCount), source: 'curated' };
  }

  // Output guard: reject responses containing URLs, emails, phones, currency amounts, or canary
  if (!isOutputSafe(validation.data)) {
    return { ideas: getFallbackIdeas(req.brief, req.refine, targetCount), source: 'curated' };
  }

  const sanitized = sanitizeDeep(validation.data) as typeof validation.data;

  // Assign IDs and source (cached AI results are still AI-generated)
  const ideas: Idea[] = sanitized.ideas.map((idea, i) => ({
    id: `ai-${Date.now()}-${i}`,
    ...idea,
    source: 'ai' as const,
  }));

  return { ideas, source: 'ai' };
}
