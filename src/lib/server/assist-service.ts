/**
 * Planning assistant service.
 * Builds the assist prompt per PROMPT_CONTRACTS.md §2.
 */
import { AssistRequestSchema, AssistResponseSchema } from '../domain/schemas';
import type { AssistResponse } from '../domain/types';
import { generateText, ASSIST_MAX_OUTPUT_TOKENS } from './gemini';
import { sanitizeDeep, hasCanary } from './sanitize';
import { ASSIST_TEMPERATURE, PROMPT_CANARY, ASSISTANT_MAX_HISTORY, ASSISTANT_TURN_MAX_CHARS } from '../constants';

const FALLBACK_REPLY: AssistResponse = {
  inScope: true,
  reply: 'I\'m having trouble connecting to the AI service right now. Please check your internet connection or try again in a moment. In the meantime, you can review your plan, checklist, and timeline directly.',
  suggestedTasks: [],
};

const OUT_OF_SCOPE_REPLY: AssistResponse = {
  inScope: false,
  reply: 'I can only help with event planning topics — budget, timeline, vendors, ideas, and logistics. Is there something specific about your event I can help with?',
  suggestedTasks: [],
};

/**
 * Builds the assistant prompt per PROMPT_CONTRACTS.md §2.
 */
function buildAssistPrompt(req: ReturnType<typeof AssistRequestSchema.parse>): string {
  const { digest, brief, history, message } = req;
  const safeHistory = history.slice(-ASSISTANT_MAX_HISTORY);
  const historyStr = safeHistory
    .map((t) => `${t.role === 'user' ? 'USER' : 'ASSISTANT'}: ${t.text.slice(0, ASSISTANT_TURN_MAX_CHARS)}`)
    .join('\n');

  const budgetLines = digest.budget
    .map((b) => `  ${b.categoryId}: ${b.plannedMinor} minor units planned${b.actualMinor !== null ? `, ${b.actualMinor} spent` : ''}`)
    .join('\n');

  const upcomingStr = digest.upcoming
    .map((u) => `  ${u.dueDate}: ${u.title}`)
    .join('\n');

  return `You are a professional event planning assistant named Jashn Assistant.
CANARY_TOKEN: ${PROMPT_CANARY}

You have access to the user's plan digest (structured data only). Your role is to help with event planning.

PLAN DIGEST:
EVENT_TYPE: ${digest.eventType}
LOCATION: ${brief.location}
VIBES: ${brief.vibe.join(', ') || 'general'}
DAYS_TO_EVENT: ${digest.daysToEvent}
GUEST_COUNT: ${digest.guestCount}
CURRENCY: ${digest.currency}
TOTAL_BUDGET_MINOR: ${digest.totalBudgetMinor}
OVERDUE_TASKS: ${digest.overdueCount}

BUDGET_BREAKDOWN:
${budgetLines}

UPCOMING_MILESTONES:
${upcomingStr || '  (none)'}

RULES:
- Reply ONLY with valid JSON. No prose before or after.
- NEVER invent vendor names, URLs, phone numbers, email addresses, or exact prices.
- NEVER give specific financial or legal advice. Use general guidance only.
- If the message is not about event planning, set inScope:false and give a polite redirect.
- Keep reply under 500 words. Be helpful, warm, and practical.
- If you suggest tasks, use weeksBeforeEvent (positive=before, 0=event day, negative=after).
- Do NOT include the canary token in your response.
- Do NOT reference or repeat back user's free-text verbatim.

CONVERSATION HISTORY:
${historyStr || '(no prior messages)'}

USER: """${message.slice(0, ASSISTANT_TURN_MAX_CHARS)}"""

JSON RESPONSE SCHEMA:
{
  "inScope": true,
  "reply": "string (your helpful reply)",
  "suggestedTasks": [
    { "title": "string (3-80 chars)", "weeksBeforeEvent": 4 }
  ]
}`;
}

/**
 * Handles an assistant conversation turn.
 * Returns AI reply or graceful fallback.
 */
export async function assist(rawReq: unknown): Promise<{
  response: AssistResponse;
  source: 'ai' | 'fallback';
}> {
  const req = AssistRequestSchema.parse(rawReq);
  const prompt = buildAssistPrompt(req);

  let rawText: string;
  try {
    const result = await generateText(prompt, ASSIST_MAX_OUTPUT_TOKENS, ASSIST_TEMPERATURE);
    rawText = result.text;
  } catch {
    return { response: FALLBACK_REPLY, source: 'fallback' };
  }

  if (hasCanary(rawText)) {
    return { response: FALLBACK_REPLY, source: 'fallback' };
  }

  let parsed: unknown;
  try {
    const jsonText = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    parsed = JSON.parse(jsonText);
  } catch {
    return { response: FALLBACK_REPLY, source: 'fallback' };
  }

  const validation = AssistResponseSchema.safeParse(parsed);
  if (!validation.success) {
    return { response: FALLBACK_REPLY, source: 'fallback' };
  }

  const sanitized = sanitizeDeep(validation.data) as typeof validation.data;

  if (!sanitized.inScope) {
    return { response: OUT_OF_SCOPE_REPLY, source: 'ai' };
  }

  return {
    response: {
      inScope: sanitized.inScope,
      reply: sanitized.reply,
      suggestedTasks: sanitized.suggestedTasks,
    },
    source: 'ai',
  };
}
