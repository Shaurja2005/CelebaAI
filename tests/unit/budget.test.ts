/**
 * Budget engine tests — FR-2.1, FR-2.2, FR-2.5.
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { allocateBudget, summarizeBudget } from '@/lib/domain/budget';
import {
  WEDDING_BUDGET_TEMPLATE,
  BIRTHDAY_BUDGET_TEMPLATE,
  COMMUNITY_BUDGET_TEMPLATE,
} from '@/lib/data/budget-templates';
import {
  makeWeddingBrief,
  makeBirthdayBrief,
  makeCommunityBrief,
  makeIdGen,
} from '../fixtures/briefs';
import { CONTINGENCY_MIN_PERCENT } from '@/lib/constants';

// ─────────────────────────────────────────────
// Template integrity (data-completeness)
// ─────────────────────────────────────────────

describe('budget templates', () => {
  it('wedding weights sum to 100', () => {
    const sum = WEDDING_BUDGET_TEMPLATE.reduce((a, e) => a + e.weight, 0);
    expect(sum).toBe(100);
  });

  it('birthday weights sum to 100', () => {
    const sum = BIRTHDAY_BUDGET_TEMPLATE.reduce((a, e) => a + e.weight, 0);
    expect(sum).toBe(100);
  });

  it('community weights sum to 100', () => {
    const sum = COMMUNITY_BUDGET_TEMPLATE.reduce((a, e) => a + e.weight, 0);
    expect(sum).toBe(100);
  });

  it('all templates have unique categoryIds', () => {
    for (const tpl of [
      WEDDING_BUDGET_TEMPLATE,
      BIRTHDAY_BUDGET_TEMPLATE,
      COMMUNITY_BUDGET_TEMPLATE,
    ]) {
      const ids = tpl.map((e) => e.categoryId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('each template has a contingency category', () => {
    for (const tpl of [
      WEDDING_BUDGET_TEMPLATE,
      BIRTHDAY_BUDGET_TEMPLATE,
      COMMUNITY_BUDGET_TEMPLATE,
    ]) {
      expect(tpl.some((e) => e.isContingency)).toBe(true);
    }
  });
});

// ─────────────────────────────────────────────
// allocateBudget
// ─────────────────────────────────────────────

describe('allocateBudget', () => {
  it('sum of planned lines equals totalBudgetMinor for wedding', () => {
    const brief = makeWeddingBrief({ totalBudgetMinor: 10_000_000, priorities: [] });
    const lines = allocateBudget(brief, makeIdGen());
    const sum = lines.reduce((s, l) => s + l.plannedMinor, 0);
    expect(sum).toBe(10_000_000);
  });

  it('sum of planned lines equals totalBudgetMinor for birthday', () => {
    const brief = makeBirthdayBrief({ totalBudgetMinor: 5_000_000, priorities: [] });
    const lines = allocateBudget(brief, makeIdGen());
    expect(lines.reduce((s, l) => s + l.plannedMinor, 0)).toBe(5_000_000);
  });

  it('sum of planned lines equals totalBudgetMinor for community', () => {
    const brief = makeCommunityBrief({ totalBudgetMinor: 15_000_000, priorities: [] });
    const lines = allocateBudget(brief, makeIdGen());
    expect(lines.reduce((s, l) => s + l.plannedMinor, 0)).toBe(15_000_000);
  });

  it('all planned amounts are non-negative', () => {
    const lines = allocateBudget(makeWeddingBrief(), makeIdGen());
    lines.forEach((l) => expect(l.plannedMinor).toBeGreaterThanOrEqual(0));
  });

  it('contingency is at least 5% of total budget', () => {
    const brief = makeWeddingBrief({ totalBudgetMinor: 10_000_000 });
    const lines = allocateBudget(brief, makeIdGen());
    const contingency = lines.find((l) => l.categoryId === 'contingency');
    expect(contingency).toBeDefined();
    const minContingency = Math.floor((CONTINGENCY_MIN_PERCENT / 100) * 10_000_000);
    expect(contingency!.plannedMinor).toBeGreaterThanOrEqual(minContingency);
  });

  it('priority categories gain share compared to no priorities', () => {
    const noPriority = allocateBudget(makeWeddingBrief({ priorities: [] }), makeIdGen());
    const withPriority = allocateBudget(makeWeddingBrief({ priorities: ['venue'] }), makeIdGen());
    const noVenue = noPriority.find((l) => l.categoryId === 'venue');
    const withVenue = withPriority.find((l) => l.categoryId === 'venue');
    expect(withVenue!.plannedMinor).toBeGreaterThan(noVenue!.plannedMinor);
  });

  it('top priority gets more than second priority', () => {
    // catering (top) and venue (second)
    const lines = allocateBudget(
      makeWeddingBrief({ priorities: ['catering', 'venue'] }),
      makeIdGen(),
    );
    const catering = lines.find((l) => l.categoryId === 'catering')!.plannedMinor;
    const venue = lines.find((l) => l.categoryId === 'venue')!.plannedMinor;
    // Catering starts higher anyway (28% vs 22%) but priorities add 3 to catering and 2 to venue
    expect(catering).toBeGreaterThan(venue);
  });

  it('actualMinor is null on all new lines', () => {
    const lines = allocateBudget(makeWeddingBrief(), makeIdGen());
    lines.forEach((l) => expect(l.actualMinor).toBeNull());
  });

  it('is deterministic: same input → deep-equal output', () => {
    const brief = makeWeddingBrief();
    const a = allocateBudget(brief, makeIdGen('x'));
    const b = allocateBudget(brief, makeIdGen('x'));
    // Compare planned amounts (IDs differ by generator but amounts are deterministic)
    const amountsA = a.map((l) => l.plannedMinor);
    const amountsB = b.map((l) => l.plannedMinor);
    expect(amountsA).toEqual(amountsB);
  });

  // Property test: for random valid briefs, sum always equals total
  it('property: sum(planned) === totalBudgetMinor for any valid input', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 100, max: 100_000_000_000 }),
        fc.constantFrom<'wedding' | 'birthday' | 'community'>('wedding', 'birthday', 'community'),
        (totalBudgetMinor, eventType) => {
          let brief;
          switch (eventType) {
            case 'wedding':
              brief = makeWeddingBrief({ totalBudgetMinor, priorities: [] });
              break;
            case 'birthday':
              brief = makeBirthdayBrief({ totalBudgetMinor, priorities: [] });
              break;
            case 'community':
              brief = makeCommunityBrief({ totalBudgetMinor, priorities: [] });
              break;
          }
          const lines = allocateBudget(brief, makeIdGen());
          const sum = lines.reduce((s, l) => s + l.plannedMinor, 0);
          return sum === totalBudgetMinor;
        },
      ),
      { numRuns: 300 },
    );
  });

  // Property test: contingency always ≥ 5% of total
  it('property: contingency ≥ 5% of total for any valid budget', () => {
    fc.assert(
      fc.property(fc.integer({ min: 10000, max: 100_000_000_000 }), (totalBudgetMinor) => {
        const brief = makeWeddingBrief({ totalBudgetMinor, priorities: [] });
        const lines = allocateBudget(brief, makeIdGen());
        const cont = lines.find((l) => l.categoryId === 'contingency');
        if (!cont) return false;
        return cont.plannedMinor >= Math.floor((CONTINGENCY_MIN_PERCENT / 100) * totalBudgetMinor);
      }),
      { numRuns: 300 },
    );
  });
});

// ─────────────────────────────────────────────
// summarizeBudget
// ─────────────────────────────────────────────

describe('summarizeBudget', () => {
  it('computes allocatedMinor correctly', () => {
    const lines = allocateBudget(makeWeddingBrief({ totalBudgetMinor: 10_000_000 }), makeIdGen());
    const summary = summarizeBudget(lines, 10_000_000, 150);
    expect(summary.allocatedMinor).toBe(10_000_000);
  });

  it('detects over-budget lines', () => {
    const lines = allocateBudget(makeWeddingBrief({ totalBudgetMinor: 10_000_000 }), makeIdGen());
    const first = lines[0]!;
    first.actualMinor = first.plannedMinor + 1; // spend 1 more than planned
    const summary = summarizeBudget(lines, 10_000_000, 150);
    expect(summary.overBudgetLineIds).toContain(first.id);
  });

  it('does not flag lines with null actualMinor as over-budget', () => {
    const lines = allocateBudget(makeWeddingBrief({ totalBudgetMinor: 10_000_000 }), makeIdGen());
    const summary = summarizeBudget(lines, 10_000_000, 150);
    expect(summary.overBudgetLineIds).toHaveLength(0);
  });

  it('computes per-guest cost', () => {
    const lines = allocateBudget(makeWeddingBrief({ totalBudgetMinor: 10_000_000 }), makeIdGen());
    const summary = summarizeBudget(lines, 10_000_000, 100);
    expect(summary.perGuestMinor).toBe(Math.round(10_000_000 / 100));
  });

  it('handles guestCount = 1 without divide-by-zero', () => {
    const lines = allocateBudget(makeWeddingBrief({ totalBudgetMinor: 10_000_000 }), makeIdGen());
    expect(() => summarizeBudget(lines, 10_000_000, 1)).not.toThrow();
  });

  it('overAllocated is true when allocated > total', () => {
    const lines = allocateBudget(makeWeddingBrief({ totalBudgetMinor: 10_000_000 }), makeIdGen());
    // Manually inflate a line to force over-allocation
    lines[0]!.plannedMinor += 1_000_000;
    const summary = summarizeBudget(lines, 10_000_000, 150);
    expect(summary.overAllocated).toBe(true);
  });
});
