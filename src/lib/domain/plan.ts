/**
 * Plan assembly — creates a full Plan from an EventBrief.
 *
 * Composes budget, timeline, run-of-show, and vendors.
 * Ideas start empty; they are filled after AI returns.
 * Pure: no I/O — now and idGen are injected.
 */
import type { EventBrief, Plan } from './types';
import { allocateBudget } from './budget';
import { generateTimeline, generateRunOfShow } from './timeline';
import { buildVendorChecklist } from './checklist';
import { PLAN_SCHEMA_VERSION } from '../constants';

type IdGen = () => string;

/**
 * Creates a new Plan from a validated EventBrief.
 * Implements the deterministic core of the wizard submit flow.
 *
 * @param brief - Validated event brief
 * @param now - Current date/time (injected for testability)
 * @param idGen - Deterministic ID generator (injected)
 * @returns A fully populated Plan with empty ideas
 */
export function createPlan(brief: EventBrief, now: Date, idGen: IdGen): Plan {
  const { milestones, compressed } = generateTimeline(brief, now, idGen);
  const runOfShow = generateRunOfShow(brief, idGen);
  const budget = allocateBudget(brief, idGen);
  const vendors = buildVendorChecklist(brief, idGen);

  const isoNow = now.toISOString();

  return {
    schemaVersion: PLAN_SCHEMA_VERSION,
    id: idGen(),
    createdAt: isoNow,
    updatedAt: isoNow,
    brief,
    budget,
    timeline: milestones,
    runOfShow,
    vendors,
    ideas: [],
    pinnedIdeaIds: [],
    compressedTimeline: compressed,
  };
}
