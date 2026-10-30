/**
 * Ideas prompt builder and AI service.
 * Assembles the ideas prompt per PROMPT_CONTRACTS.md and returns a validated IdeasResponse.
 */
import { IdeasRequestSchema, IdeasResponseSchema } from '../domain/schemas';
import type { IdeasRequest, Idea } from '../domain/types';
import { generateText, IDEAS_MAX_OUTPUT_TOKENS } from './gemini';
import { sanitizeDeep, hasCanary } from './sanitize';
import { IDEAS_TEMPERATURE, PROMPT_CANARY } from '../constants';
import { deriveBudgetTier } from '../data/budget-tiers';
import {
  WEDDING_FALLBACK_IDEAS,
  BIRTHDAY_FALLBACK_IDEAS,
  COMMUNITY_FALLBACK_IDEAS,
} from '../data/fallback-ideas';
import type { CuratedIdea } from '../data/fallback-ideas';
import type { BudgetCategoryId } from '../domain/types';

/**
 * Returns curated fallback ideas for the event type (for when AI is unavailable).
 */
function getFallbackIdeas(eventType: IdeasRequest['brief']['eventType']): Idea[] {
  let raw: readonly CuratedIdea<BudgetCategoryId>[];
  switch (eventType) {
    case 'wedding': raw = WEDDING_FALLBACK_IDEAS as CuratedIdea<BudgetCategoryId>[]; break;
    case 'birthday': raw = BIRTHDAY_FALLBACK_IDEAS as CuratedIdea<BudgetCategoryId>[]; break;
    case 'community': raw = COMMUNITY_FALLBACK_IDEAS as CuratedIdea<BudgetCategoryId>[]; break;
  }
  return raw.map((idea, i) => ({
    id: `curated-${i}`,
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
 * Builds the structured ideas prompt per PROMPT_CONTRACTS.md §1.
 */
function buildIdeasPrompt(req: IdeasRequest): string {
  const { brief, refine, excludeTitles, count } = req;
  const budgetTier = deriveBudgetTier(brief.totalBudgetMinor, brief.guestCount, brief.currency);
  const targetCount = count ?? 8;

  const exclude =
    excludeTitles && excludeTitles.length > 0
      ? `EXCLUDE these exact titles: ${excludeTitles.map((t) => `"${t}"`).join(', ')}.`
      : '';

  const refineClause = refine ? `REFINE preference: ${refine}.` : '';

  const vibeStr = brief.vibe.length > 0 ? brief.vibe.join(', ') : 'no preference';
  const prioritiesStr = brief.priorities.length > 0 ? brief.priorities.join(', ') : 'none';
  const dietaryStr =
    brief.constraints.dietary.length > 0
      ? brief.constraints.dietary.join(', ')
      : 'no restrictions';
  const accessibilityStr = brief.constraints.accessibilityNeeds ? 'YES' : 'NO';
  const kidsStr = brief.constraints.kidsPresent ? 'YES' : 'NO';
  const honoreeAgeStr =
    brief.eventType === 'birthday' && brief.honoreeAge !== undefined
      ? `\nHONOREE_AGE: ${brief.honoreeAge}`
      : '';

  return `You are a helpful event planning assistant.
CANARY_TOKEN: ${PROMPT_CANARY}

Generate exactly ${targetCount} creative, practical event ideas for a ${brief.eventType} event.

BRIEF:
EVENT_TYPE: ${brief.eventType}
BUDGET_TIER: ${budgetTier}
GUEST_COUNT: ${brief.guestCount}
VENUE_TYPE: ${brief.venueType}
VIBE: ${vibeStr}
PRIORITIES: ${prioritiesStr}
DIETARY: ${dietaryStr}
ACCESSIBILITY_NEEDED: ${accessibilityStr}
KIDS_PRESENT: ${kidsStr}${honoreeAgeStr}
STYLE_NOTES: """${brief.styleNotes}"""

${refineClause}
${exclude}

RULES:
- Return JSON ONLY. No markdown. No prose before or after.
- Do NOT invent vendor names, URLs, phone numbers, or email addresses.
- Do NOT state exact currency amounts. Use cost tiers only.
- Every idea must have: category, title (3-80 chars), description (10-400 chars), whyItFits (10-200 chars), costTier (low|medium|high), effort (low|medium|high), budgetCategoryId.
- budgetCategoryId must be one of the valid categories for ${brief.eventType}: ${getValidCategoryIds(brief.eventType).join(', ')}.
- Ideas must be diverse: cover at least 4 different categories.
- Ideas must be practical and achievable for the given budget tier and guest count.
- Do NOT include ideas that require specific named vendors or purchased brand products.

JSON SCHEMA:
{
  "ideas": [
    {
      "category": "theme|decor|menu|entertainment|activity|favor|venue-style|other",
      "title": "string",
      "description": "string",
      "whyItFits": "string",
      "costTier": "low|medium|high",
      "effort": "low|medium|high",
      "budgetCategoryId": "string"
    }
  ]
}`;
}

function getValidCategoryIds(eventType: IdeasRequest['brief']['eventType']): string[] {
  switch (eventType) {
    case 'wedding':
      return ['venue', 'catering', 'photo-video', 'decor-flowers', 'attire-beauty', 'entertainment-music', 'invitations', 'transport-stay', 'ceremony-rituals', 'favors-gifts', 'contingency'];
    case 'birthday':
      return ['venue', 'food-cake', 'decor', 'entertainment', 'invitations', 'favors', 'photography', 'supplies', 'contingency'];
    case 'community':
      return ['venue-permits', 'food-refreshments', 'sound-av-stage', 'decor-signage', 'activities', 'publicity-printing', 'safety-insurance', 'volunteer-appreciation', 'cleanup-waste', 'contingency'];
  }
}

/**
 * Generates ideas. Returns AI ideas or curated fallback with a flag.
 */
export async function generateIdeas(rawReq: unknown): Promise<{
  ideas: Idea[];
  source: 'ai' | 'curated';
  aiError?: string;
}> {
  const req = IdeasRequestSchema.parse(rawReq);
  const prompt = buildIdeasPrompt(req);

  let rawText: string;
  let cached = false;
  try {
    const result = await generateText(prompt, IDEAS_MAX_OUTPUT_TOKENS, IDEAS_TEMPERATURE);
    rawText = result.text;
    cached = result.cached;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI unavailable';
    return { ideas: getFallbackIdeas(req.brief.eventType), source: 'curated', aiError: message };
  }

  // Canary check
  if (hasCanary(rawText)) {
    return { ideas: getFallbackIdeas(req.brief.eventType), source: 'curated', aiError: 'AI output guardrail triggered' };
  }

  // Parse JSON
  let parsed: unknown;
  try {
    // Strip potential markdown code fences
    const jsonText = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    parsed = JSON.parse(jsonText);
  } catch {
    return { ideas: getFallbackIdeas(req.brief.eventType), source: 'curated', aiError: 'AI response was not valid JSON' };
  }

  // Validate with zod
  const validation = IdeasResponseSchema.safeParse(parsed);
  if (!validation.success) {
    return { ideas: getFallbackIdeas(req.brief.eventType), source: 'curated', aiError: 'AI response failed schema validation' };
  }

  // Sanitize text fields
  const sanitized = sanitizeDeep(validation.data) as typeof validation.data;

  // Assign IDs and source
  const ideas: Idea[] = sanitized.ideas.map((idea, i) => ({
    id: `ai-${Date.now()}-${i}`,
    ...idea,
    source: cached ? ('curated' as const) : ('ai' as const),
  }));

  return { ideas, source: 'ai' };
}
