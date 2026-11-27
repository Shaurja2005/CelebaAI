/**
 * Test fixtures: valid EventBrief instances for all three event types.
 */
import type { EventBrief } from '@/lib/domain/types';
import { PLAN_SCHEMA_VERSION } from '@/lib/constants';

/** Creates a wedding brief with optional overrides. */
export function makeWeddingBrief(overrides: Partial<EventBrief> = {}): EventBrief {
  return {
    schemaVersion: PLAN_SCHEMA_VERSION,
    eventType: 'wedding',
    title: 'Our Wedding',
    eventDate: '2027-06-15',
    guestCount: 150,
    currency: 'INR',
    totalBudgetMinor: 180_000_000, // ₹18,00,000 in paise
    location: 'Mumbai',
    venueType: 'indoor',
    vibe: ['traditional', 'elegant'],
    styleNotes: 'South Indian traditions with modern touches',
    priorities: ['catering', 'photo-video'],
    constraints: {
      dietary: ['vegetarian', 'jain'],
      accessibilityNeeds: false,
      kidsPresent: true,
      notes: '',
    },
    ...overrides,
  } as EventBrief;
}

/** Creates a birthday brief with optional overrides. */
export function makeBirthdayBrief(overrides: Partial<EventBrief> = {}): EventBrief {
  return {
    schemaVersion: PLAN_SCHEMA_VERSION,
    eventType: 'birthday',
    title: "Mia's 7th Birthday",
    eventDate: '2026-12-20',
    guestCount: 25,
    currency: 'INR',
    totalBudgetMinor: 4_000_000, // ₹40,000 in paise
    location: 'Bengaluru',
    venueType: 'indoor',
    vibe: ['playful', 'family-friendly'],
    styleNotes: 'Unicorn theme, bright colours',
    priorities: ['food-cake', 'entertainment'],
    constraints: {
      dietary: ['nut-free'],
      accessibilityNeeds: false,
      kidsPresent: true,
      notes: 'Several children with nut allergies',
    },
    honoreeAge: 7,
    ...overrides,
  } as EventBrief;
}

/** Creates a community event brief with optional overrides. */
export function makeCommunityBrief(overrides: Partial<EventBrief> = {}): EventBrief {
  return {
    schemaVersion: PLAN_SCHEMA_VERSION,
    eventType: 'community',
    title: 'Neighbourhood Heritage Festival',
    eventDate: '2027-02-28',
    guestCount: 400,
    currency: 'INR',
    totalBudgetMinor: 15_000_000, // ₹1,50,000 in paise
    location: 'Delhi',
    venueType: 'outdoor',
    vibe: ['cultural', 'family-friendly', 'festive'],
    styleNotes: 'Celebrating local heritage and diversity',
    priorities: ['food-refreshments', 'activities'],
    constraints: {
      dietary: ['vegetarian', 'halal'],
      accessibilityNeeds: true,
      kidsPresent: true,
      notes: 'Need ramp access and accessible toilets',
    },
    ...overrides,
  } as EventBrief;
}

/** Deterministic sequential ID generator for tests. */
export function makeIdGen(prefix = 'test'): () => string {
  let counter = 0;
  return () => `${prefix}-${++counter}`;
}

/** Fixed "now" for tests (2026-11-01 12:00:00 UTC — same calendar date in all major timezones). */
export const FIXED_NOW = new Date('2026-11-01T12:00:00Z');

/** Fixed today string matching FIXED_NOW in UTC. */
export const FIXED_TODAY = '2026-11-01';
