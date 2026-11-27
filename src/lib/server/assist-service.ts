/**
 * Planning assistant service.
 * Builds the assist prompt per PROMPT_CONTRACTS.md §3 and validates outputs with guards.
 */
import { AssistRequestSchema, AssistResponseSchema } from '../domain/schemas';
import type { AssistResponse } from '../domain/types';
import { generateText, ASSIST_MAX_OUTPUT_TOKENS } from './gemini';
import { hasCanary, isOutputSafe, sanitizeDeep } from './sanitize';
import { ASSIST_SYSTEM_PROMPT, buildAssistPrompt } from './prompts';
import { ASSIST_TEMPERATURE } from '../constants';

const FALLBACK_REPLY: AssistResponse = {
  inScope: true,
  reply:
    "I'm having trouble connecting to the AI service right now. Your plan is safe and editable — please try again in a moment, or review your budget, timeline, and checklists directly.",
  suggestedTasks: [],
};

const UNSAFE_OUTPUT_REPLY: AssistResponse = {
  inScope: true,
  reply: "I couldn't produce a safe answer to that. Could you rephrase your planning question?",
  suggestedTasks: [],
};

const OUT_OF_SCOPE_REPLY: AssistResponse = {
  inScope: false,
  reply:
    'I can only help with event planning topics — budget, timeline, vendors, ideas, and logistics. Is there something specific about your event I can help with?',
  suggestedTasks: [],
};

/**
 * Handles an assistant conversation turn.
 * Returns AI reply or graceful fallback. Never throws on AI errors.
 */
export async function assist(rawReq: unknown): Promise<{
  response: AssistResponse;
  source: 'ai' | 'fallback';
}> {
  const req = AssistRequestSchema.parse(rawReq);
  const prompt = buildAssistPrompt(req);

  let rawText: string;
  try {
    const result = await generateText(
      prompt,
      ASSIST_MAX_OUTPUT_TOKENS,
      ASSIST_TEMPERATURE,
      ASSIST_SYSTEM_PROMPT,
    );
    rawText = result.text;
  } catch {
    return { response: FALLBACK_REPLY, source: 'fallback' };
  }

  if (hasCanary(rawText)) {
    return { response: UNSAFE_OUTPUT_REPLY, source: 'fallback' };
  }

  let parsed: unknown;
  try {
    const jsonText = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    parsed = JSON.parse(jsonText);
  } catch {
    return { response: FALLBACK_REPLY, source: 'fallback' };
  }

  const validation = AssistResponseSchema.safeParse(parsed);
  if (!validation.success) {
    return { response: FALLBACK_REPLY, source: 'fallback' };
  }

  if (!isOutputSafe(validation.data)) {
    return { response: UNSAFE_OUTPUT_REPLY, source: 'fallback' };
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
