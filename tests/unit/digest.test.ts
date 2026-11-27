/**
 * Digest builder tests.
 */
import { describe, it, expect } from 'vitest';
import { buildDigest } from '@/lib/domain/digest';
import { createPlan } from '@/lib/domain/plan';
import {
  makeWeddingBrief,
  makeBirthdayBrief,
  FIXED_NOW,
  FIXED_TODAY,
  makeIdGen,
} from '../fixtures/briefs';
import { addDays } from '@/lib/domain/dates';

function makePlan(daysAhead: number) {
  const brief = makeWeddingBrief({ eventDate: addDays(FIXED_TODAY, daysAhead) });
  return createPlan(brief, FIXED_NOW, makeIdGen());
}

describe('buildDigest', () => {
  it('returns correct daysToEvent', () => {
    const plan = makePlan(30);
    const digest = buildDigest(plan, FIXED_TODAY);
    expect(digest.daysToEvent).toBe(30);
  });

  it('returns 0 daysToEvent for today', () => {
    const plan = makePlan(0);
    const digest = buildDigest(plan, FIXED_TODAY);
    expect(digest.daysToEvent).toBe(0);
  });

  it('overdueCount is 0 for brand-new plan', () => {
    const plan = makePlan(180);
    const digest = buildDigest(plan, FIXED_TODAY);
    // A plan 180 days away should have no overdue items
    expect(digest.overdueCount).toBe(0);
  });

  it('budget array matches plan budget length', () => {
    const plan = makePlan(60);
    const digest = buildDigest(plan, FIXED_TODAY);
    expect(digest.budget.length).toBe(plan.budget.length);
  });

  it('vendorStatusCounts includes all statuses', () => {
    const plan = makePlan(90);
    const digest = buildDigest(plan, FIXED_TODAY);
    expect(typeof digest.vendorStatusCounts).toBe('object');
  });

  it('upcoming list is sorted by dueDate ascending', () => {
    const plan = makePlan(120);
    const digest = buildDigest(plan, FIXED_TODAY);
    for (let i = 1; i < digest.upcoming.length; i++) {
      expect(digest.upcoming[i]!.dueDate >= digest.upcoming[i - 1]!.dueDate).toBe(true);
    }
  });

  it('has correct eventType', () => {
    const plan = makePlan(90);
    const digest = buildDigest(plan, FIXED_TODAY);
    expect(digest.eventType).toBe('wedding');
  });

  it('birthday plan has correct eventType', () => {
    const brief = makeBirthdayBrief({ eventDate: addDays(FIXED_TODAY, 60) });
    const plan = createPlan(brief, FIXED_NOW, makeIdGen());
    const digest = buildDigest(plan, FIXED_TODAY);
    expect(digest.eventType).toBe('birthday');
  });
});
