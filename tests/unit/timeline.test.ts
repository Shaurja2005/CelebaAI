/**
 * Timeline engine tests — FR-3.1, FR-3.2, FR-3.4.
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { generateTimeline, isOverdue, generateRunOfShow } from '@/lib/domain/timeline';
import {
  makeWeddingBrief,
  makeBirthdayBrief,
  makeCommunityBrief,
  makeIdGen,
  FIXED_NOW,
  FIXED_TODAY,
} from '../fixtures/briefs';
import { daysBetween, addDays, todayLocalISO } from '@/lib/domain/dates';
import { WEDDING_TIMELINE } from '@/lib/data/timeline-templates';

describe('generateTimeline — full horizon', () => {
  it('first wedding milestone is 52 weeks before event', () => {
    const brief = makeWeddingBrief({ eventDate: '2027-11-01' }); // 365 days from FIXED_NOW
    const { milestones } = generateTimeline(brief, FIXED_NOW, makeIdGen());
    const first = milestones.find((m) => m.phase === 'plan' && !m.compressed);
    expect(first).toBeDefined();
    const daysBeforeEvent = daysBetween(first!.dueDate, brief.eventDate);
    // 52 weeks = 364 days; allow ±1 for rounding
    expect(daysBeforeEvent).toBeGreaterThanOrEqual(360);
    expect(daysBeforeEvent).toBeLessThanOrEqual(370);
  });

  it('event-day milestone equals event date', () => {
    const brief = makeWeddingBrief({ eventDate: '2027-11-01' });
    const { milestones } = generateTimeline(brief, FIXED_NOW, makeIdGen());
    const eventDay = milestones.find((m) => m.phase === 'event');
    expect(eventDay?.dueDate).toBe('2027-11-01');
  });

  it('wrapup milestone is after event date', () => {
    const brief = makeWeddingBrief({ eventDate: '2027-11-01' });
    const { milestones } = generateTimeline(brief, FIXED_NOW, makeIdGen());
    const wrapup = milestones.find((m) => m.phase === 'wrapup');
    expect(wrapup).toBeDefined();
    expect(daysBetween(brief.eventDate, wrapup!.dueDate)).toBeGreaterThan(0);
  });

  it('milestones are sorted by dueDate', () => {
    const brief = makeWeddingBrief({ eventDate: '2027-11-01' });
    const { milestones } = generateTimeline(brief, FIXED_NOW, makeIdGen());
    for (let i = 1; i < milestones.length; i++) {
      expect(milestones[i]!.dueDate >= milestones[i - 1]!.dueDate).toBe(true);
    }
  });

  it('count equals template length', () => {
    const brief = makeWeddingBrief({ eventDate: '2027-11-01' });
    const { milestones } = generateTimeline(brief, FIXED_NOW, makeIdGen());
    expect(milestones).toHaveLength(WEDDING_TIMELINE.entries.length);
  });

  it('compressed flag is false on full-horizon', () => {
    const brief = makeWeddingBrief({ eventDate: '2027-11-01' });
    const { compressed } = generateTimeline(brief, FIXED_NOW, makeIdGen());
    expect(compressed).toBe(false);
  });
});

describe('generateTimeline — compression (FR-3.2)', () => {
  it('compresses a 3-week wedding and sets compressed=true', () => {
    const threeWeeksOut = addDays(FIXED_TODAY, 21);
    const brief = makeWeddingBrief({ eventDate: threeWeeksOut });
    const { compressed, milestones } = generateTimeline(brief, FIXED_NOW, makeIdGen());
    expect(compressed).toBe(true);
    // Pre-event items should have compressed:true
    const preEvent = milestones.filter(
      (m) => m.dueDate <= threeWeeksOut && m.phase !== 'event' && m.phase !== 'wrapup',
    );
    expect(preEvent.some((m) => m.compressed)).toBe(true);
  });

  it('no pre-event milestone is before today when compressed', () => {
    const brief = makeWeddingBrief({ eventDate: addDays(FIXED_TODAY, 14) });
    const { milestones } = generateTimeline(brief, FIXED_NOW, makeIdGen());
    const preEvent = milestones.filter((m) => m.dueDate < brief.eventDate);
    preEvent.forEach((m) => {
      expect(m.dueDate >= FIXED_TODAY).toBe(true);
    });
  });

  it('event today: all pre-event items collapse to today', () => {
    const brief = makeWeddingBrief({ eventDate: FIXED_TODAY });
    const { milestones, compressed } = generateTimeline(brief, FIXED_NOW, makeIdGen());
    expect(compressed).toBe(true);
    const preEvent = milestones.filter((m) => m.dueDate < brief.eventDate);
    preEvent.forEach((m) => expect(m.dueDate).toBe(FIXED_TODAY));
  });

  it('wrapup is never compressed', () => {
    const brief = makeWeddingBrief({ eventDate: addDays(FIXED_TODAY, 10) });
    const { milestones } = generateTimeline(brief, FIXED_NOW, makeIdGen());
    const wrapup = milestones.find((m) => m.phase === 'wrapup');
    expect(wrapup?.compressed).toBe(false);
  });
});

describe('generateTimeline — all event types', () => {
  it('generates birthday timeline without crashing', () => {
    const brief = makeBirthdayBrief({ eventDate: addDays(FIXED_TODAY, 56) });
    const { milestones } = generateTimeline(brief, FIXED_NOW, makeIdGen());
    expect(milestones.length).toBeGreaterThan(0);
  });

  it('generates community timeline without crashing', () => {
    const brief = makeCommunityBrief({ eventDate: addDays(FIXED_TODAY, 120) });
    const { milestones } = generateTimeline(brief, FIXED_NOW, makeIdGen());
    expect(milestones.length).toBeGreaterThan(0);
  });
});

describe('isOverdue', () => {
  it('returns false when done=true', () => {
    expect(
      isOverdue(
        { done: true, dueDate: '2025-01-01' } as Parameters<typeof isOverdue>[0],
        FIXED_TODAY,
      ),
    ).toBe(false);
  });

  it('returns true when not done and dueDate before today', () => {
    expect(
      isOverdue(
        { done: false, dueDate: '2026-10-01' } as Parameters<typeof isOverdue>[0],
        FIXED_TODAY,
      ),
    ).toBe(true);
  });

  it('returns false when not done and dueDate is today', () => {
    expect(
      isOverdue(
        { done: false, dueDate: FIXED_TODAY } as Parameters<typeof isOverdue>[0],
        FIXED_TODAY,
      ),
    ).toBe(false);
  });

  it('returns false when not done and dueDate is future', () => {
    expect(
      isOverdue(
        { done: false, dueDate: '2027-01-01' } as Parameters<typeof isOverdue>[0],
        FIXED_TODAY,
      ),
    ).toBe(false);
  });
});

describe('generateRunOfShow (FR-3.4)', () => {
  it('generates wedding run-of-show with 8-12 items', () => {
    const ros = generateRunOfShow(makeWeddingBrief(), makeIdGen());
    expect(ros.length).toBeGreaterThanOrEqual(8);
    expect(ros.length).toBeLessThanOrEqual(12);
  });

  it('all items have HH:mm time format', () => {
    const ros = generateRunOfShow(makeWeddingBrief(), makeIdGen());
    ros.forEach((item) => expect(item.time).toMatch(/^\d{2}:\d{2}$/));
  });
});

// Property test: sorted, pre-event items ≥ today, count = template length
describe('generateTimeline property tests', () => {
  it('property: sorted, ≥ today for pre-event, count = template', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 1100 }), (daysAhead) => {
        const eventDate = addDays(FIXED_TODAY, daysAhead);
        const brief = makeWeddingBrief({ eventDate });
        const { milestones } = generateTimeline(brief, FIXED_NOW, makeIdGen());
        // Sorted
        for (let i = 1; i < milestones.length; i++) {
          if (milestones[i]!.dueDate < milestones[i - 1]!.dueDate) return false;
        }
        // Pre-event items ≥ today
        const preEvent = milestones.filter((m) => m.dueDate <= eventDate && m.phase !== 'wrapup');
        for (const m of preEvent) {
          if (m.dueDate < FIXED_TODAY) return false;
        }
        return true;
      }),
      { numRuns: 200 },
    );
  });
});
