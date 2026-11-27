/**
 * Client-side plan persistence via localStorage.
 *
 * All data is validated with zod on read.
 * PLAN_MAX_BYTES guards against oversized reads.
 * Falls back gracefully on any error (missing/corrupt/oversized).
 */
import type { Plan } from '@/lib/domain/types';
import { PlanSchema } from '@/lib/domain/schemas';
import { PLAN_STORAGE_KEY, PLAN_MAX_BYTES } from '@/lib/constants';

export type LoadPlanResult =
  { status: 'empty' } | { status: 'ok'; plan: Plan } | { status: 'corrupt' };

/**
 * Loads the plan from localStorage and distinguishes empty vs ok vs corrupt.
 * Corrupt or oversized entries are discarded safely.
 */
export function loadPlanWithStatus(): LoadPlanResult {
  if (typeof window === 'undefined') return { status: 'empty' };
  try {
    const raw = window.localStorage.getItem(PLAN_STORAGE_KEY);
    if (!raw) return { status: 'empty' };
    if (new TextEncoder().encode(raw).length > PLAN_MAX_BYTES) {
      return { status: 'corrupt' };
    }
    const parsed: unknown = JSON.parse(raw);
    const result = PlanSchema.safeParse(parsed);
    if (!result.success) {
      return { status: 'corrupt' };
    }
    return { status: 'ok', plan: result.data };
  } catch {
    return { status: 'corrupt' };
  }
}

/**
 * Loads the plan from localStorage and validates with zod.
 * Returns null if missing, corrupt, oversized, or fails validation.
 */
export function loadPlan(): Plan | null {
  const res = loadPlanWithStatus();
  return res.status === 'ok' ? res.plan : null;
}

/**
 * Saves the plan to localStorage.
 * Returns false if serialization or storage fails (e.g. private mode quota exceeded).
 */
export function savePlan(plan: Plan): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
    return true;
  } catch {
    return false;
  }
}

/**
 * Removes the plan from localStorage.
 */
export function clearPlan(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PLAN_STORAGE_KEY);
  } catch {
    // Ignore — private mode or security restrictions
  }
}

/**
 * Exports the plan as a downloadable JSON file.
 * Uses an <a> element click — works in all modern browsers.
 */
export function exportPlanJson(plan: Plan): void {
  if (typeof window === 'undefined') return;
  const json = JSON.stringify(plan, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `jashn-plan-${plan.id.slice(0, 8)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/**
 * Imports a plan from a JSON File object.
 * Validates size and schema before returning.
 * Returns null if the file is oversized, not JSON, or fails schema validation.
 */
export async function importPlanFromFile(file: File): Promise<Plan | null> {
  if (file.size > PLAN_MAX_BYTES) return null;
  try {
    const text = await file.text();
    const parsed: unknown = JSON.parse(text);
    const result = PlanSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/**
 * Exports the plan's ICS content as a downloadable .ics file.
 */
export function downloadIcs(icsContent: string, filename: string): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
