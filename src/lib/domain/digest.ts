/**
 * Plan digest builder — compact summary sent to the planning assistant.
 *
 * The digest contains only structured/whitelisted data, no user-authored
 * free text. This keeps the digest injection-free.
 * Pure: no I/O — today is injected.
 */
import type { Plan, PlanDigest, VendorStatus } from './types';
import { daysBetween } from './dates';

/** Maximum upcoming milestones to include in the digest. */
const MAX_UPCOMING = 8 as const;

/**
 * Builds a compact PlanDigest for use in the assistant prompt.
 * Implements IMPLEMENTATION.md §5.7 digest spec.
 *
 * @param plan - The current plan
 * @param today - Today's date as YYYY-MM-DD (injected)
 * @returns Compact digest with no user-authored free text
 */
export function buildDigest(plan: Plan, today: string): PlanDigest {
  const daysToEvent = daysBetween(today, plan.brief.eventDate);

  const budget = plan.budget.map((line) => ({
    categoryId: line.categoryId,
    plannedMinor: line.plannedMinor,
    actualMinor: line.actualMinor,
  }));

  // Upcoming: soonest not-done milestones, up to MAX_UPCOMING
  const upcoming = plan.timeline
    .filter((m) => !m.done && m.dueDate >= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, MAX_UPCOMING)
    .map((m) => ({ title: m.title, dueDate: m.dueDate }));

  const overdueCount = plan.timeline.filter(
    (m) => !m.done && m.dueDate < today,
  ).length;

  // Count vendor statuses
  const vendorStatusCounts: Partial<Record<VendorStatus, number>> = {};
  for (const vendor of plan.vendors) {
    vendorStatusCounts[vendor.status] = (vendorStatusCounts[vendor.status] ?? 0) + 1;
  }

  return {
    eventType: plan.brief.eventType,
    daysToEvent,
    guestCount: plan.brief.guestCount,
    currency: plan.brief.currency,
    totalBudgetMinor: plan.brief.totalBudgetMinor,
    budget,
    upcoming,
    overdueCount,
    vendorStatusCounts: vendorStatusCounts as Record<VendorStatus, number>,
  };
}
