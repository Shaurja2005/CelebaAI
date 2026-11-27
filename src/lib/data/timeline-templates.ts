/**
 * Timeline milestone templates per event type.
 * `weeksBefore`: weeks before the event date. 0 = event day. Negative = after event.
 * Phase labels guide the UI grouping.
 */
import type { MilestonePhase } from '../domain/types';

export interface TimelineTemplateEntry {
  readonly weeksBefore: number;
  readonly phase: MilestonePhase;
  readonly title: string;
}

export interface TimelineTemplate {
  readonly horizonWeeks: number;
  readonly entries: readonly TimelineTemplateEntry[];
}

/** Wedding: 52-week horizon */
export const WEDDING_TIMELINE: TimelineTemplate = {
  horizonWeeks: 52,
  entries: [
    { weeksBefore: 52, phase: 'plan', title: 'Set total budget and draft guest list' },
    { weeksBefore: 50, phase: 'book', title: 'Shortlist and book venue; lock the date' },
    { weeksBefore: 44, phase: 'book', title: 'Book photographer/videographer' },
    { weeksBefore: 40, phase: 'plan', title: 'Shortlist caterers; schedule tastings' },
    {
      weeksBefore: 36,
      phase: 'prepare',
      title: 'Start attire shopping and beauty trials planning',
    },
    { weeksBefore: 30, phase: 'prepare', title: 'Send save-the-dates' },
    {
      weeksBefore: 26,
      phase: 'book',
      title: 'Book entertainment and decorator; arrange guest accommodation',
    },
    { weeksBefore: 20, phase: 'prepare', title: 'Finalize menu; design invitations' },
    { weeksBefore: 16, phase: 'prepare', title: 'Send invitations' },
    { weeksBefore: 12, phase: 'book', title: 'Book transport; schedule hair/makeup trials' },
    { weeksBefore: 8, phase: 'confirm', title: 'Set RSVP deadline; finalize decor plan' },
    { weeksBefore: 6, phase: 'prepare', title: 'Final attire fittings' },
    {
      weeksBefore: 4,
      phase: 'confirm',
      title: 'Confirm all vendors in writing; draft seating plan',
    },
    {
      weeksBefore: 2,
      phase: 'confirm',
      title: 'Share final headcount with caterer; settle balance payments',
    },
    {
      weeksBefore: 1,
      phase: 'confirm',
      title: 'Rehearsal; pack emergency kit; share day-of schedule with vendors',
    },
    { weeksBefore: 0, phase: 'event', title: 'Wedding day' },
    {
      weeksBefore: -1,
      phase: 'wrapup',
      title: 'Send thank-you notes; collect photos; settle final invoices',
    },
  ],
} as const;

/** Birthday: 8-week horizon */
export const BIRTHDAY_TIMELINE: TimelineTemplate = {
  horizonWeeks: 8,
  entries: [
    { weeksBefore: 8, phase: 'plan', title: 'Set budget, guest list and date' },
    { weeksBefore: 7, phase: 'book', title: 'Book venue or confirm home setup' },
    { weeksBefore: 6, phase: 'plan', title: 'Pick theme and activities' },
    { weeksBefore: 5, phase: 'plan', title: 'Shortlist cake and entertainment' },
    { weeksBefore: 4, phase: 'prepare', title: 'Send invitations' },
    { weeksBefore: 3, phase: 'book', title: 'Order cake, decor and supplies; book entertainer' },
    { weeksBefore: 2, phase: 'confirm', title: 'Follow up on RSVPs; prepare return gifts' },
    { weeksBefore: 1, phase: 'confirm', title: 'Confirm vendors; finalize food quantities' },
    { weeksBefore: 0, phase: 'event', title: 'Birthday day' },
    { weeksBefore: -1, phase: 'wrapup', title: 'Send thank-you messages; settle payments' },
  ],
} as const;

/** Community event: 16-week horizon */
export const COMMUNITY_TIMELINE: TimelineTemplate = {
  horizonWeeks: 16,
  entries: [
    {
      weeksBefore: 16,
      phase: 'plan',
      title: 'Form organizing committee; define goals and audience',
    },
    { weeksBefore: 14, phase: 'book', title: 'Check permissions and permits; secure venue' },
    { weeksBefore: 12, phase: 'plan', title: 'Set budget; approach sponsors' },
    { weeksBefore: 10, phase: 'prepare', title: 'Recruit and assign volunteers' },
    { weeksBefore: 8, phase: 'book', title: 'Book sound/AV, stage, and food vendors' },
    { weeksBefore: 6, phase: 'prepare', title: 'Launch publicity campaign' },
    {
      weeksBefore: 4,
      phase: 'confirm',
      title: 'Finalize safety, first-aid, crowd and insurance plan',
    },
    { weeksBefore: 2, phase: 'confirm', title: 'Volunteer briefing; finalize run-of-show' },
    { weeksBefore: 1, phase: 'confirm', title: 'Confirm vendors; site walk-through' },
    { weeksBefore: 0, phase: 'event', title: 'Event day' },
    {
      weeksBefore: -1,
      phase: 'wrapup',
      title: 'Clean-up review; thank sponsors and volunteers; publish a short report',
    },
  ],
} as const;

/** Run-of-show templates: day-of timed items per event type. */
export interface RunOfShowTemplate {
  readonly time: string;
  readonly title: string;
}

export const WEDDING_RUN_OF_SHOW: readonly RunOfShowTemplate[] = [
  { time: '08:00', title: 'Bridal party arrives for preparation' },
  { time: '10:00', title: 'Photographer and videographer arrive; getting-ready shots' },
  { time: '12:00', title: 'Venue décor and setup complete' },
  { time: '14:00', title: 'Ceremony begins' },
  { time: '15:00', title: 'Post-ceremony photos with family and wedding party' },
  { time: '16:00', title: 'Cocktail hour and guest arrival at reception venue' },
  { time: '17:00', title: 'Reception doors open; couple introduced' },
  { time: '18:30', title: 'Dinner service begins' },
  { time: '20:00', title: 'First dance, toasts and speeches' },
  { time: '21:00', title: 'Dancing and celebration' },
  { time: '23:00', title: 'Cake cutting; send-off preparations' },
  { time: '23:30', title: 'Grand send-off' },
] as const;

export const BIRTHDAY_RUN_OF_SHOW: readonly RunOfShowTemplate[] = [
  { time: '09:00', title: 'Venue setup: decor, tables and activity stations' },
  { time: '11:00', title: 'Final checks; host ready to welcome guests' },
  { time: '12:00', title: 'Guests arrive; welcome and introductions' },
  { time: '12:30', title: 'Activities and games begin' },
  { time: '14:00', title: 'Food and refreshments served' },
  { time: '15:00', title: 'Cake ceremony and birthday song' },
  { time: '15:30', title: 'Gift opening (if planned)' },
  { time: '16:00', title: 'Return favors distributed; guests begin departing' },
  { time: '16:30', title: 'Wrap-up and venue clean' },
] as const;

export const COMMUNITY_RUN_OF_SHOW: readonly RunOfShowTemplate[] = [
  { time: '07:00', title: 'Volunteer teams arrive; site setup begins' },
  { time: '09:00', title: 'Volunteer briefing and zone assignments' },
  { time: '10:00', title: 'Venue opens to public' },
  { time: '10:30', title: 'Opening ceremony and welcome address' },
  { time: '11:00', title: 'Programme Block 1: activities and performances' },
  { time: '13:00', title: 'Lunch and refreshment break' },
  { time: '14:00', title: 'Programme Block 2: workshops and community booths' },
  { time: '16:00', title: 'Closing ceremony and acknowledgements' },
  { time: '16:30', title: 'Venue closes to public' },
  { time: '17:00', title: 'Volunteer clean-up and site restoration' },
  { time: '18:30', title: 'Equipment and hired items returned; final handover' },
] as const;
