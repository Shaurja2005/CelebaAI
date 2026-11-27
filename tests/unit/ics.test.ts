/**
 * ICS builder tests — RFC 5545 compliance.
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { buildIcs } from '@/lib/domain/ics';
import { createPlan } from '@/lib/domain/plan';
import { makeWeddingBrief, makeIdGen, FIXED_NOW } from '../fixtures/briefs';

function makePlan() {
  const brief = makeWeddingBrief({ eventDate: '2027-06-15' });
  return createPlan(brief, FIXED_NOW, makeIdGen());
}

describe('buildIcs', () => {
  it('starts with BEGIN:VCALENDAR', () => {
    const ics = buildIcs(makePlan(), FIXED_NOW);
    expect(ics).toMatch(/^BEGIN:VCALENDAR/);
  });

  it('ends with END:VCALENDAR\\r\\n', () => {
    const ics = buildIcs(makePlan(), FIXED_NOW);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('all lines are CRLF-terminated', () => {
    const ics = buildIcs(makePlan(), FIXED_NOW);
    // No bare LF (not preceded by CR)
    expect(ics).not.toMatch(/(?<!\r)\n/);
  });

  it('no unfolded line exceeds 75 octets', () => {
    const ics = buildIcs(makePlan(), FIXED_NOW);
    const encoder = new TextEncoder();
    const lines = ics.split('\r\n').filter((l) => l.length > 0);
    for (const line of lines) {
      const bytes = encoder.encode(line).length;
      expect(bytes, `Line exceeds 75 octets: "${line}"`).toBeLessThanOrEqual(75);
    }
  });

  it('contains DTSTART;VALUE=DATE for milestones', () => {
    const ics = buildIcs(makePlan(), FIXED_NOW);
    expect(ics).toContain('DTSTART;VALUE=DATE:');
  });

  it('contains unique UIDs', () => {
    const plan = makePlan();
    const ics = buildIcs(plan, FIXED_NOW);
    const uidMatches = ics.match(/UID:.+@jashn\.app/g) ?? [];
    const uids = uidMatches.map((m) => m.replace('UID:', ''));
    expect(new Set(uids).size).toBe(uids.length);
  });

  it('omits completed milestones', () => {
    const plan = makePlan();
    const first = plan.timeline[0]!;
    const firstId = first.id;
    plan.timeline[0]!.done = true;
    const ics = buildIcs(plan, FIXED_NOW);
    // The UID for the done milestone should not appear
    expect(ics).not.toContain(`${firstId}@jashn.app`);
  });

  it('escapes backslash in summary', () => {
    const plan = makePlan();
    plan.timeline[0]!.title = 'Title with \\ backslash';
    plan.timeline[0]!.done = false;
    const ics = buildIcs(plan, FIXED_NOW);
    expect(ics).toContain('\\\\');
  });

  it('escapes semicolons in summary', () => {
    const plan = makePlan();
    plan.timeline[0]!.title = 'Title; with semicolon';
    plan.timeline[0]!.done = false;
    const ics = buildIcs(plan, FIXED_NOW);
    expect(ics).toContain('\\;');
  });

  it('escapes commas in summary', () => {
    const plan = makePlan();
    plan.timeline[0]!.title = 'Title, with comma';
    plan.timeline[0]!.done = false;
    const ics = buildIcs(plan, FIXED_NOW);
    expect(ics).toContain('\\,');
  });

  it('folds lines longer than 75 octets including multi-byte UTF-8 characters', () => {
    const plan = makePlan();
    // Place 4-byte emoji right across the 75-byte fold boundary ('SUMMARY:' = 8 bytes + 66 'a's = 74 bytes)
    plan.timeline[0]!.title = `${'a'.repeat(66)}🎉🎉🎉 ${'सजावट '.repeat(8)}`;
    plan.timeline[0]!.done = false;
    const ics = buildIcs(plan, FIXED_NOW);
    const encoder = new TextEncoder();
    const lines = ics.split('\r\n').filter((l) => l.length > 0);
    expect(lines.some((l) => l.startsWith(' '))).toBe(true);
    for (const line of lines) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  // Property: random titles never produce unfolded >75-octet lines
  it('property: any title never produces lines >75 octets', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 200 }), (title) => {
        const plan = makePlan();
        plan.timeline[0]!.title = title;
        plan.timeline[0]!.done = false;
        const ics = buildIcs(plan, FIXED_NOW);
        const encoder = new TextEncoder();
        const lines = ics.split('\r\n').filter((l) => l.length > 0);
        return lines.every((l) => encoder.encode(l).length <= 75);
      }),
      { numRuns: 300 },
    );
  });

  // Property: no bare LF in any output
  it('property: output never contains bare LF', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 100 }), (title) => {
        const plan = makePlan();
        plan.timeline[0]!.title = title;
        plan.timeline[0]!.done = false;
        const ics = buildIcs(plan, FIXED_NOW);
        return !/(?<!\r)\n/.test(ics);
      }),
      { numRuns: 300 },
    );
  });
});
