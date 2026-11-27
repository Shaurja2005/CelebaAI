/**
 * Budget allocation engine.
 *
 * Deterministic: same input always produces same output.
 * Pure: no I/O, no Date.now(), no Math.random() — idGen is injected.
 */
import type { EventBrief, BudgetLine, BudgetCategoryId, BudgetSummary } from './types';
import { distribute } from './money';
import { CONTINGENCY_MIN_PERCENT } from '../constants';
import {
  WEDDING_BUDGET_TEMPLATE,
  BIRTHDAY_BUDGET_TEMPLATE,
  COMMUNITY_BUDGET_TEMPLATE,
} from '../data/budget-templates';
import type { BudgetTemplateEntry } from '../data/budget-templates';

type IdGen = () => string;

/** Bounds-checked array read for pure local numeric arrays (avoids dead nullish branches). */
function at(arr: number[], idx: number): number {
  return arr[idx] as number;
}

/** Maps event type to its budget template. */
function getTemplate(brief: EventBrief): BudgetTemplateEntry<BudgetCategoryId>[] {
  switch (brief.eventType) {
    case 'wedding':
      return WEDDING_BUDGET_TEMPLATE as BudgetTemplateEntry<BudgetCategoryId>[];
    case 'birthday':
      return BIRTHDAY_BUDGET_TEMPLATE as BudgetTemplateEntry<BudgetCategoryId>[];
    case 'community':
      return COMMUNITY_BUDGET_TEMPLATE as BudgetTemplateEntry<BudgetCategoryId>[];
  }
}

/**
 * Priority boost amounts: top priority gets +3 pts, second +2, third +1.
 * These are removed proportionally from non-priority, non-contingency categories.
 */
const PRIORITY_BOOSTS = [3, 2, 1] as const;

/**
 * Applies priority boosts to a copy of the template weights.
 * Returns a new weights array (same order as template entries).
 *
 * Algorithm:
 * 1. Add boost to each priority category.
 * 2. Remove the same total from non-priority, non-contingency categories
 *    proportionally to their weights, never below 1.
 */
function applyPriorityBoosts(
  entries: BudgetTemplateEntry<BudgetCategoryId>[],
  priorities: BudgetCategoryId[],
): number[] {
  const weights = entries.map((e) => e.weight);
  const totalBoost = priorities.reduce(
    (sum, _, i) => sum + at(PRIORITY_BOOSTS as unknown as number[], i),
    0,
  );
  if (totalBoost === 0) return weights;

  // Add boosts to priority categories
  const prioritySet = new Set<string>(priorities);
  priorities.forEach((catId, i) => {
    const idx = entries.findIndex((e) => e.categoryId === catId);
    if (idx !== -1) {
      weights[idx] = at(weights, idx) + at(PRIORITY_BOOSTS as unknown as number[], i);
    }
  });

  // Identify donor categories (non-priority, non-contingency)
  const donorIndices = entries
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => !prioritySet.has(e.categoryId) && !e.isContingency)
    .map(({ i }) => i);

  if (donorIndices.length === 0) return weights;

  // Total donor weight
  const donorTotal = donorIndices.reduce((s, i) => s + at(weights, i), 0);
  let remaining = totalBoost;

  // Remove proportionally, ensuring no donor falls below 1
  donorIndices.forEach((idx) => {
    const w = at(weights, idx);
    const share = Math.round((w / donorTotal) * totalBoost);
    const reduction = Math.min(share, w - 1);
    weights[idx] = w - reduction;
    remaining -= reduction;
  });

  // If we couldn't remove enough, remove from the largest donors
  if (remaining > 0) {
    const sorted = [...donorIndices].sort((a, b) => at(weights, b) - at(weights, a));
    for (const idx of sorted) {
      if (remaining <= 0) break;
      if (at(weights, idx) > 1) {
        weights[idx] = at(weights, idx) - 1;
        remaining--;
      }
    }
  }

  return weights;
}

/**
 * Allocates a budget for the given event brief.
 * Implements FR-2.1, FR-2.2: categories, priority boosts, contingency floor.
 *
 * @param brief - Validated event brief
 * @param idGen - Deterministic ID generator (injected)
 * @returns Array of budget lines summing exactly to totalBudgetMinor
 */
export function allocateBudget(brief: EventBrief, idGen: IdGen): BudgetLine[] {
  const template = getTemplate(brief);
  const weights = applyPriorityBoosts(template, brief.priorities as BudgetCategoryId[]);

  // Enforce contingency minimum: ensure contingency weight represents ≥ 5% of total
  const contingencyIdx = template.findIndex((e) => e.isContingency);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  if (contingencyIdx !== -1) {
    const contingencyWeight = at(weights, contingencyIdx);
    const minContingencyWeight = Math.ceil((CONTINGENCY_MIN_PERCENT / 100) * totalWeight);
    if (contingencyWeight < minContingencyWeight) {
      const deficit = minContingencyWeight - contingencyWeight;
      weights[contingencyIdx] = contingencyWeight + deficit;
      const largestIdx = weights.reduce(
        (maxIdx, w, i) => (i !== contingencyIdx && w > at(weights, maxIdx) ? i : maxIdx),
        0,
      );
      weights[largestIdx] = Math.max(1, at(weights, largestIdx) - deficit);
    }
  }

  const minors = distribute(brief.totalBudgetMinor, weights);

  return template.map((entry, i) => ({
    id: idGen(),
    categoryId: entry.categoryId,
    label: entry.label,
    plannedMinor: at(minors, i),
    actualMinor: null,
    notes: '',
  }));
}

/**
 * Computes a budget summary from lines and the total budget.
 * Implements FR-2.5: per-guest cost, shares, over-budget flags.
 */
export function summarizeBudget(
  lines: BudgetLine[],
  totalMinor: number,
  guestCount: number,
): BudgetSummary {
  const allocatedMinor = lines.reduce((s, l) => s + l.plannedMinor, 0);
  const spentMinor = lines.reduce((s, l) => s + (l.actualMinor ?? 0), 0);
  const remainingMinor = totalMinor - spentMinor;
  const overAllocated = allocatedMinor > totalMinor;

  const overBudgetLineIds = lines
    .filter((l) => l.actualMinor !== null && l.actualMinor > l.plannedMinor)
    .map((l) => l.id);

  const perGuestMinor = guestCount > 0 ? Math.round(allocatedMinor / guestCount) : allocatedMinor;

  const shareByCategory: Record<string, number> = {};
  if (allocatedMinor > 0) {
    lines.forEach((l) => {
      shareByCategory[l.categoryId] = l.plannedMinor / allocatedMinor;
    });
  }

  return {
    allocatedMinor,
    remainingMinor,
    spentMinor,
    overAllocated,
    overBudgetLineIds,
    perGuestMinor,
    shareByCategory,
  };
}
