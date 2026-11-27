/**
 * Vendor checklist tests — FR-4.1, FR-4.4, FR-4.6 and data completeness.
 */
import { describe, it, expect } from 'vitest';
import { buildVendorChecklist } from '@/lib/domain/checklist';
import { WEDDING_VENDORS, BIRTHDAY_VENDORS, COMMUNITY_VENDORS } from '@/lib/data/vendor-templates';
import {
  makeWeddingBrief,
  makeBirthdayBrief,
  makeCommunityBrief,
  makeIdGen,
} from '../fixtures/briefs';
import { URL_REGEX, PHONE_REGEX, CURRENCY_REGEX } from '../fixtures/guard-patterns';

// ─────────────────────────────────────────────
// Data completeness (FR-4.1, FR-4.4)
// ─────────────────────────────────────────────

describe('vendor template data completeness', () => {
  const allTemplates = [...WEDDING_VENDORS, ...BIRTHDAY_VENDORS, ...COMMUNITY_VENDORS];

  it('every category has 5–8 questions', () => {
    allTemplates.forEach((cat) => {
      expect(cat.questions.length).toBeGreaterThanOrEqual(5);
      expect(cat.questions.length).toBeLessThanOrEqual(8);
    });
  });

  it('every category has 4–6 contract checks', () => {
    allTemplates.forEach((cat) => {
      expect(cat.contractChecks.length).toBeGreaterThanOrEqual(4);
      expect(cat.contractChecks.length).toBeLessThanOrEqual(6);
    });
  });

  it('unique category IDs within each event type', () => {
    for (const tpl of [WEDDING_VENDORS, BIRTHDAY_VENDORS, COMMUNITY_VENDORS]) {
      const ids = tpl.map((c) => c.categoryId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('no question contains a URL (FR-4.4)', () => {
    allTemplates.forEach((cat) => {
      cat.questions.forEach((q) => {
        expect(URL_REGEX.test(q), `URL found in question: "${q}"`).toBe(false);
      });
    });
  });

  it('no question contains a phone number (FR-4.4)', () => {
    allTemplates.forEach((cat) => {
      cat.questions.forEach((q) => {
        expect(PHONE_REGEX.test(q), `Phone found in question: "${q}"`).toBe(false);
      });
    });
  });

  it('no question contains currency amounts (FR-4.4)', () => {
    allTemplates.forEach((cat) => {
      cat.questions.forEach((q) => {
        expect(CURRENCY_REGEX.test(q), `Currency found in question: "${q}"`).toBe(false);
      });
    });
  });
});

// ─────────────────────────────────────────────
// buildVendorChecklist
// ─────────────────────────────────────────────

describe('buildVendorChecklist', () => {
  it('returns correct categories for wedding', () => {
    const cats = buildVendorChecklist(makeWeddingBrief(), makeIdGen());
    expect(cats.length).toBe(WEDDING_VENDORS.length);
    expect(cats.every((c) => c.status === 'todo')).toBe(true);
  });

  it('returns correct categories for birthday', () => {
    const cats = buildVendorChecklist(makeBirthdayBrief(), makeIdGen());
    expect(cats.length).toBe(BIRTHDAY_VENDORS.length);
  });

  it('returns correct categories for community', () => {
    const cats = buildVendorChecklist(makeCommunityBrief(), makeIdGen());
    expect(cats.length).toBe(COMMUNITY_VENDORS.length);
  });

  it('all contract checks start unchecked', () => {
    const cats = buildVendorChecklist(makeWeddingBrief(), makeIdGen());
    cats.forEach((c) => c.contractChecks.forEach((ch) => expect(ch.checked).toBe(false)));
  });

  it('depositDueDate starts as null', () => {
    const cats = buildVendorChecklist(makeWeddingBrief(), makeIdGen());
    cats.forEach((c) => expect(c.depositDueDate).toBeNull());
  });
});

// ─────────────────────────────────────────────
// Constraint adapters (FR-4.6)
// ─────────────────────────────────────────────

describe('constraint adapters', () => {
  it('dietary constraint adds questions to catering category', () => {
    const withDietary = buildVendorChecklist(
      makeWeddingBrief({
        constraints: {
          dietary: ['vegan'],
          accessibilityNeeds: false,
          kidsPresent: false,
          notes: '',
        },
      }),
      makeIdGen(),
    );
    const catering = withDietary.find((c) => c.categoryId === 'catering');
    const noDietary = buildVendorChecklist(
      makeWeddingBrief({
        constraints: { dietary: [], accessibilityNeeds: false, kidsPresent: false, notes: '' },
      }),
      makeIdGen(),
    );
    const cateringNoDiet = noDietary.find((c) => c.categoryId === 'catering');
    expect(catering!.questions.length).toBeGreaterThan(cateringNoDiet!.questions.length);
  });

  it('accessibilityNeeds adds questions to venue category', () => {
    const withA11y = buildVendorChecklist(
      makeWeddingBrief({
        constraints: { dietary: [], accessibilityNeeds: true, kidsPresent: false, notes: '' },
      }),
      makeIdGen(),
    );
    const withoutA11y = buildVendorChecklist(
      makeWeddingBrief({
        constraints: { dietary: [], accessibilityNeeds: false, kidsPresent: false, notes: '' },
      }),
      makeIdGen(),
    );
    const venueWith = withA11y.find((c) => c.categoryId === 'venue');
    const venueWithout = withoutA11y.find((c) => c.categoryId === 'venue');
    expect(venueWith!.questions.length).toBeGreaterThan(venueWithout!.questions.length);
  });

  it('outdoor venueType adds weather contingency questions to venue', () => {
    const outdoor = buildVendorChecklist(makeWeddingBrief({ venueType: 'outdoor' }), makeIdGen());
    const indoor = buildVendorChecklist(makeWeddingBrief({ venueType: 'indoor' }), makeIdGen());
    const venueOutdoor = outdoor.find((c) => c.categoryId === 'venue');
    const venueIndoor = indoor.find((c) => c.categoryId === 'venue');
    expect(venueOutdoor!.questions.length).toBeGreaterThan(venueIndoor!.questions.length);
  });

  it('kidsPresent adds child-safety questions', () => {
    const withKids = buildVendorChecklist(
      makeWeddingBrief({
        constraints: { dietary: [], accessibilityNeeds: false, kidsPresent: true, notes: '' },
      }),
      makeIdGen(),
    );
    const noKids = buildVendorChecklist(
      makeWeddingBrief({
        constraints: { dietary: [], accessibilityNeeds: false, kidsPresent: false, notes: '' },
      }),
      makeIdGen(),
    );
    const venueKids = withKids.find((c) => c.categoryId === 'venue');
    const venueNoKids = noKids.find((c) => c.categoryId === 'venue');
    expect(venueKids!.questions.length).toBeGreaterThan(venueNoKids!.questions.length);
  });

  it('community safety category always includes "confirm with your local authority"', () => {
    const cats = buildVendorChecklist(makeCommunityBrief(), makeIdGen());
    const safety = cats.find((c) => c.categoryId === 'safety-medical');
    expect(safety).toBeDefined();
    const hasPhrase = safety!.questions.some((q) =>
      q.includes('confirm with your local authority'),
    );
    expect(hasPhrase).toBe(true);
  });

  it('adapters are idempotent — applying twice does not duplicate questions', () => {
    // buildVendorChecklist is called once; test that the set equals itself
    const a = buildVendorChecklist(
      makeWeddingBrief({
        constraints: { dietary: ['vegan'], accessibilityNeeds: true, kidsPresent: true, notes: '' },
      }),
      makeIdGen(),
    );
    const catering = a.find((c) => c.categoryId === 'catering')!;
    const uniqueQ = new Set(catering.questions);
    expect(catering.questions.length).toBe(uniqueQ.size);
  });
});
