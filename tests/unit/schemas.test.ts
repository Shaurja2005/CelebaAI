/**
 * Zod schema tests — FR-1.2 boundary conditions.
 */
import { describe, it, expect } from 'vitest';
import { EventBriefSchema, PlanSchema } from '@/lib/domain/schemas';
import { createPlan } from '@/lib/domain/plan';
import {
  makeWeddingBrief,
  makeBirthdayBrief,
  makeCommunityBrief,
  makeIdGen,
  FIXED_NOW,
} from '../fixtures/briefs';
import { PLAN_SCHEMA_VERSION } from '@/lib/constants';

describe('EventBriefSchema boundary tests (FR-1.2)', () => {
  it('accepts a valid wedding brief', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief());
    expect(result.success).toBe(true);
  });

  it('rejects title of 0 characters', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief({ title: '' }));
    expect(result.success).toBe(false);
  });

  it('rejects title of 81 characters', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief({ title: 'a'.repeat(81) }));
    expect(result.success).toBe(false);
  });

  it('accepts title of exactly 80 characters', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief({ title: 'a'.repeat(80) }));
    expect(result.success).toBe(true);
  });

  it('rejects guestCount of 0', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief({ guestCount: 0 }));
    expect(result.success).toBe(false);
  });

  it('accepts guestCount of 1', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief({ guestCount: 1 }));
    expect(result.success).toBe(true);
  });

  it('accepts guestCount of 5000', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief({ guestCount: 5000 }));
    expect(result.success).toBe(true);
  });

  it('rejects guestCount of 5001', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief({ guestCount: 5001 }));
    expect(result.success).toBe(false);
  });

  it('rejects non-integer guestCount', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief({ guestCount: 1.5 }));
    expect(result.success).toBe(false);
  });

  it('rejects totalBudgetMinor of 0', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief({ totalBudgetMinor: 0 }));
    expect(result.success).toBe(false);
  });

  it('rejects totalBudgetMinor above cap', () => {
    const result = EventBriefSchema.safeParse(
      makeWeddingBrief({ totalBudgetMinor: 100_000_000_001 }),
    );
    expect(result.success).toBe(false);
  });

  it('rejects invalid currency', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief({ currency: 'JPY' as 'INR' }));
    expect(result.success).toBe(false);
  });

  it('accepts all 8 valid currencies', () => {
    const currencies = ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD', 'AED'] as const;
    currencies.forEach((currency) => {
      const result = EventBriefSchema.safeParse(makeWeddingBrief({ currency }));
      expect(result.success, `Currency ${currency} should be valid`).toBe(true);
    });
  });

  it('rejects invalid date format', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief({ eventDate: '15-06-2026' }));
    expect(result.success).toBe(false);
  });

  it('rejects invalid date value', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief({ eventDate: '2026-02-30' }));
    expect(result.success).toBe(false);
  });

  it('rejects priorities with more than 3 items', () => {
    const result = EventBriefSchema.safeParse(
      makeWeddingBrief({
        priorities: ['catering', 'venue', 'photo-video', 'decor-flowers'] as never,
      }),
    );
    expect(result.success).toBe(false);
  });

  it('rejects unknown keys (strict mode)', () => {
    const brief = { ...makeWeddingBrief(), unknownField: 'oops' };
    const result = EventBriefSchema.safeParse(brief);
    expect(result.success).toBe(false);
  });

  it('rejects styleNotes over 300 chars', () => {
    const result = EventBriefSchema.safeParse(makeWeddingBrief({ styleNotes: 'x'.repeat(301) }));
    expect(result.success).toBe(false);
  });

  it('rejects vibe array over 5 items', () => {
    const result = EventBriefSchema.safeParse(
      makeWeddingBrief({
        vibe: ['elegant', 'rustic', 'traditional', 'modern', 'playful', 'festive'] as never,
      }),
    );
    expect(result.success).toBe(false);
  });
});

describe('PlanSchema round-trip', () => {
  it('a generated plan validates successfully', () => {
    const plan = createPlan(makeWeddingBrief(), FIXED_NOW, makeIdGen());
    const result = PlanSchema.safeParse(plan);
    expect(result.success).toBe(true);
  });

  it('a generated birthday plan validates successfully', () => {
    const plan = createPlan(makeBirthdayBrief(), FIXED_NOW, makeIdGen());
    expect(PlanSchema.safeParse(plan).success).toBe(true);
  });

  it('a generated community plan validates successfully', () => {
    const plan = createPlan(makeCommunityBrief(), FIXED_NOW, makeIdGen());
    expect(PlanSchema.safeParse(plan).success).toBe(true);
  });

  it('rejects plan with wrong schemaVersion', () => {
    const plan = createPlan(makeWeddingBrief(), FIXED_NOW, makeIdGen());
    const broken = { ...plan, schemaVersion: 2 };
    expect(PlanSchema.safeParse(broken).success).toBe(false);
  });
});
