/**
 * Timeline generation engine.
 *
 * Generates backward-planned milestones from a template.
 * Compresses the schedule if the event is closer than the template horizon.
 * Pure: no I/O, no Date.now() — now and idGen are injected.
 */
import type { EventBrief, Milestone, RunOfShowItem } from './types';
import { addDays, daysBetween, todayLocalISO, parseISODate } from './dates';
import {
  WEDDING_TIMELINE,
  BIRTHDAY_TIMELINE,
  COMMUNITY_TIMELINE,
  WEDDING_RUN_OF_SHOW,
  BIRTHDAY_RUN_OF_SHOW,
  COMMUNITY_RUN_OF_SHOW,
} from '../data/timeline-templates';
import type { TimelineTemplate } from '../data/timeline-templates';

type IdGen = () => string;

/** Returns the timeline template for the given event type. */
function getTemplate(eventType: EventBrief['eventType']): TimelineTemplate {
  switch (eventType) {
    case 'wedding':
      return WEDDING_TIMELINE;
    case 'birthday':
      return BIRTHDAY_TIMELINE;
    case 'community':
      return COMMUNITY_TIMELINE;
  }
}

/**
 * Generates milestone dates from a template.
 * Implements FR-3.1 and FR-3.2 (compression for short-notice events).
 *
 * @param brief - Validated event brief
 * @param now - Current date/time (injected for testability)
 * @param idGen - Deterministic ID generator
 * @returns { milestones, compressed }
 */
export function generateTimeline(
  brief: EventBrief,
  now: Date,
  idGen: IdGen,
): { milestones: Milestone[]; compressed: boolean } {
  const template = getTemplate(brief.eventType);
  const today = todayLocalISO(now);
  const daysAvailable = daysBetween(today, brief.eventDate);
  const horizonDays = template.horizonWeeks * 7;
  const compressed = daysAvailable < horizonDays;
  const scale = compressed ? daysAvailable / horizonDays : 1;

  const milestones: Milestone[] = template.entries.map((entry) => {
    let dueDate: string;

    if (entry.weeksBefore < 0) {
      // Post-event: add days after event (never compressed)
      dueDate = addDays(brief.eventDate, Math.abs(entry.weeksBefore) * 7);
    } else if (entry.weeksBefore === 0) {
      dueDate = brief.eventDate;
    } else {
      // Pre-event
      const rawDays = Math.round(entry.weeksBefore * 7 * scale);
      const candidateDate = addDays(brief.eventDate, -rawDays);

      // Clamp to today (never in the past)
      if (daysBetween(today, candidateDate) < 0) {
        dueDate = today;
      } else {
        dueDate = candidateDate;
      }
    }

    return {
      id: idGen(),
      title: entry.title,
      dueDate,
      phase: entry.phase,
      done: false,
      owner: '',
      source: 'template' as const,
      compressed: compressed && entry.weeksBefore > 0,
    };
  });

  // Enforce strictly non-decreasing order for pre-event items
  // by adjusting ties to maintain at least 1-day spacing where possible
  const preEvent = milestones.filter(
    (m) => daysBetween(today, m.dueDate) >= 0 && m.dueDate <= brief.eventDate,
  );
  let lastDue = today;
  for (const m of preEvent) {
    if (m.dueDate === brief.eventDate) {
      lastDue = brief.eventDate;
      continue;
    }
    const dueParsed = parseISODate(m.dueDate);
    const lastParsed = parseISODate(lastDue);
    if (dueParsed < lastParsed) {
      // Clamp to lastDue if it went backward
      m.dueDate = lastDue;
    }
    lastDue = m.dueDate;
  }

  // Sort: pre-event by dueDate, then post-event by dueDate
  const sorted = milestones.sort((a, b) => {
    const aMs = parseISODate(a.dueDate);
    const bMs = parseISODate(b.dueDate);
    if (aMs !== bMs) return aMs - bMs;
    // template order as stable tie-break (index)
    return (
      template.entries.findIndex((e) => e.title === a.title) -
      template.entries.findIndex((e) => e.title === b.title)
    );
  });

  return { milestones: sorted, compressed };
}

/**
 * Returns true if a milestone is overdue (not done and dueDate < today).
 *
 * @param milestone - The milestone to check
 * @param today - Today's date as YYYY-MM-DD (injected)
 */
export function isOverdue(milestone: Milestone, today: string): boolean {
  if (milestone.done) return false;
  return daysBetween(today, milestone.dueDate) < 0;
}

/**
 * Generates the run-of-show for event day.
 * Implements FR-3.4.
 */
export function generateRunOfShow(brief: EventBrief, idGen: IdGen): RunOfShowItem[] {
  let template: typeof WEDDING_RUN_OF_SHOW;
  switch (brief.eventType) {
    case 'wedding':
      template = WEDDING_RUN_OF_SHOW;
      break;
    case 'birthday':
      template = BIRTHDAY_RUN_OF_SHOW;
      break;
    case 'community':
      template = COMMUNITY_RUN_OF_SHOW;
      break;
  }
  return template.map((entry) => ({
    id: idGen(),
    time: entry.time,
    title: entry.title,
  }));
}

/**
 * Converts a weeksBeforeEvent integer from the assistant into a dueDate string.
 */
export function weeksToDueDate(weeksBeforeEvent: number, eventDate: string): string {
  if (weeksBeforeEvent <= 0) {
    return addDays(eventDate, Math.abs(weeksBeforeEvent) * 7);
  }
  return addDays(eventDate, -(weeksBeforeEvent * 7));
}

/** Returns the phase label for display. */
export const PHASE_LABELS: Record<Milestone['phase'], string> = {
  plan: 'Planning',
  book: 'Booking',
  prepare: 'Preparation',
  confirm: 'Confirmation',
  event: 'Event Day',
  wrapup: 'Wrap-up',
} as const;
