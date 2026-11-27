/**
 * Plan creation & PlanReducer unit tests — FR-2.x, FR-3.x, FR-4.x, FR-5.x, Gate 6 performance.
 */
import { describe, it, expect } from 'vitest';
import { createPlan } from '@/lib/domain/plan';
import { planReducer } from '@/context/plan-context';
import { allocateBudget } from '@/lib/domain/budget';
import { weeksToDueDate } from '@/lib/domain/timeline';
import { makeWeddingBrief, makeIdGen, FIXED_NOW, FIXED_TODAY } from '../fixtures/briefs';
import { addDays } from '@/lib/domain/dates';

describe('createPlan performance & integrity', () => {
  it('completes in < 50 ms for a 5,000-guest wedding', () => {
    const brief = makeWeddingBrief({
      guestCount: 5000,
      eventDate: addDays(FIXED_TODAY, 365),
      priorities: ['catering', 'venue', 'photo-video'],
    });
    const start = performance.now();
    const plan = createPlan(brief, FIXED_NOW, makeIdGen());
    const elapsed = performance.now() - start;

    expect(elapsed).toBeLessThan(50);
    expect(plan.budget.reduce((s, l) => s + l.plannedMinor, 0)).toBe(brief.totalBudgetMinor);
    expect(plan.runOfShow.length).toBeGreaterThanOrEqual(8);
  });
});

describe('weeksToDueDate', () => {
  it('computes pre-event and post-event dates', () => {
    expect(weeksToDueDate(2, '2027-06-15')).toBe('2027-06-01');
    expect(weeksToDueDate(0, '2027-06-15')).toBe('2027-06-15');
    expect(weeksToDueDate(-1, '2027-06-15')).toBe('2027-06-22');
  });
});

describe('planReducer transitions', () => {
  const baseBrief = makeWeddingBrief({ eventDate: addDays(FIXED_TODAY, 200) });
  const basePlan = createPlan(baseBrief, FIXED_NOW, makeIdGen());

  it('handles LOAD and CLEAR', () => {
    const loaded = planReducer(null, { type: 'LOAD', plan: basePlan });
    expect(loaded?.id).toBe(basePlan.id);
    expect(planReducer(loaded, { type: 'CLEAR' })).toBeNull();
  });

  it('handles UPDATE_BUDGET_LINE and RESET_BUDGET', () => {
    const first = basePlan.budget[0]!;
    const updated = planReducer(basePlan, {
      type: 'UPDATE_BUDGET_LINE',
      line: { ...first, actualMinor: 50_000 },
    });
    expect(updated?.budget[0]?.actualMinor).toBe(50_000);

    const suggested = allocateBudget(baseBrief, makeIdGen());
    const reset = planReducer(updated, { type: 'RESET_BUDGET', lines: suggested });
    expect(reset?.budget[0]?.actualMinor).toBeNull();
  });

  it('handles milestone toggle, add, update, owner, and delete', () => {
    const m0 = basePlan.timeline[0]!;
    const toggled = planReducer(basePlan, { type: 'TOGGLE_MILESTONE', id: m0.id });
    expect(toggled?.timeline[0]?.done).toBe(!m0.done);

    const added = planReducer(toggled, {
      type: 'ADD_MILESTONE',
      milestone: {
        id: 'custom-1',
        title: 'Custom task',
        dueDate: addDays(FIXED_TODAY, 10),
        phase: 'prepare',
        done: false,
        owner: '',
        source: 'user',
        compressed: false,
      },
    });
    expect(added?.timeline.some((m) => m.id === 'custom-1')).toBe(true);

    const edited = planReducer(added, {
      type: 'UPDATE_MILESTONE',
      id: 'custom-1',
      title: 'Renamed task',
      dueDate: addDays(FIXED_TODAY, 20),
    });
    expect(edited?.timeline.find((m) => m.id === 'custom-1')?.title).toBe('Renamed task');

    const withOwner = planReducer(edited, {
      type: 'SET_MILESTONE_OWNER',
      id: 'custom-1',
      owner: 'Priya',
    });
    expect(withOwner?.timeline.find((m) => m.id === 'custom-1')?.owner).toBe('Priya');

    const deleted = planReducer(withOwner, { type: 'DELETE_MILESTONE', id: 'custom-1' });
    expect(deleted?.timeline.some((m) => m.id === 'custom-1')).toBe(false);
  });

  it('handles vendor status, contract checks, deposit date, and notes', () => {
    const v0 = basePlan.vendors[0]!;
    let state = planReducer(basePlan, {
      type: 'TOGGLE_VENDOR_STATUS',
      id: v0.id,
      status: 'booked',
    });
    expect(state?.vendors[0]?.status).toBe('booked');

    state = planReducer(state, {
      type: 'TOGGLE_CONTRACT_CHECK',
      vendorId: v0.id,
      checkIndex: 0,
    });
    expect(state?.vendors[0]?.contractChecks[0]?.checked).toBe(true);

    state = planReducer(state, {
      type: 'SET_DEPOSIT_DUE_DATE',
      vendorId: v0.id,
      date: '2027-01-15',
    });
    expect(state?.vendors[0]?.depositDueDate).toBe('2027-01-15');

    state = planReducer(state, {
      type: 'UPDATE_VENDOR_NOTES',
      vendorId: v0.id,
      notes: 'Ask about setup hours',
    });
    expect(state?.vendors[0]?.notes).toBe('Ask about setup hours');
  });

  it('handles ideas, pinning, and run of show updates', () => {
    const idea = {
      id: 'idea-1',
      category: 'theme' as const,
      title: 'Floral canopy',
      description: 'Seasonal blooms canopy for entrance.',
      whyItFits: 'Fits traditional outdoor vibe.',
      costTier: 'medium' as const,
      effort: 'medium' as const,
      budgetCategoryId: 'decor-flowers' as const,
      source: 'ai' as const,
    };
    let state = planReducer(basePlan, { type: 'SET_IDEAS', ideas: [idea] });
    expect(state?.ideas).toHaveLength(1);

    state = planReducer(state, { type: 'TOGGLE_PIN_IDEA', id: 'idea-1' });
    expect(state?.pinnedIdeaIds).toContain('idea-1');

    state = planReducer(state, { type: 'TOGGLE_PIN_IDEA', id: 'idea-1' });
    expect(state?.pinnedIdeaIds).not.toContain('idea-1');

    state = planReducer(state, {
      type: 'UPDATE_RUN_OF_SHOW',
      items: [{ id: 'r1', time: '09:00', title: 'Setup' }],
    });
    expect(state?.runOfShow).toHaveLength(1);
  });
});
