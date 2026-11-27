import type { EventType, CurrencyCode, VenueType } from '@/lib/domain/types';
import {
  WEDDING_BUDGET_TEMPLATE,
  BIRTHDAY_BUDGET_TEMPLATE,
  COMMUNITY_BUDGET_TEMPLATE,
} from '@/lib/data/budget-templates';

export interface FormState {
  eventType: EventType;
  title: string;
  eventDate: string;
  location: string;
  guestCount: string;
  currency: CurrencyCode;
  totalBudgetMajor: string;
  venueType: VenueType;
  honoreeAge: string;
  vibe: string[];
  priorities: string[];
  styleNotes: string;
  dietary: string[];
  accessibilityNeeds: boolean;
  kidsPresent: boolean;
  constraintNotes: string;
}

export const INITIAL_FORM_STATE: FormState = {
  eventType: 'wedding',
  title: '',
  eventDate: '',
  location: '',
  guestCount: '',
  currency: 'INR',
  totalBudgetMajor: '',
  venueType: 'either',
  honoreeAge: '',
  vibe: [],
  priorities: [],
  styleNotes: '',
  dietary: [],
  accessibilityNeeds: false,
  kidsPresent: false,
  constraintNotes: '',
};

export const EVENT_TYPES: { value: EventType; label: string; emoji: string; desc: string }[] = [
  {
    value: 'wedding',
    label: 'Wedding',
    emoji: '💍',
    desc: '52-week timeline, 11 budget categories',
  },
  {
    value: 'birthday',
    label: 'Birthday',
    emoji: '🎂',
    desc: '8-week timeline, fun themes & activities',
  },
  {
    value: 'community',
    label: 'Community Event',
    emoji: '🎪',
    desc: '16-week timeline, permits & volunteers',
  },
];

export const CURRENCIES: { value: CurrencyCode; symbol: string; label: string }[] = [
  { value: 'INR', symbol: '₹', label: 'INR (₹)' },
  { value: 'USD', symbol: '$', label: 'USD ($)' },
  { value: 'EUR', symbol: '€', label: 'EUR (€)' },
  { value: 'GBP', symbol: '£', label: 'GBP (£)' },
  { value: 'AUD', symbol: 'A$', label: 'AUD (A$)' },
  { value: 'CAD', symbol: 'C$', label: 'CAD (C$)' },
  { value: 'SGD', symbol: 'S$', label: 'SGD (S$)' },
  { value: 'AED', symbol: 'AED', label: 'AED' },
];

export const VIBES = [
  'elegant',
  'rustic',
  'traditional',
  'modern',
  'playful',
  'minimalist',
  'festive',
  'eco-friendly',
  'family-friendly',
  'luxury',
  'intimate',
  'cultural',
] as const;

export const DIETARY_OPTIONS = [
  'vegetarian',
  'vegan',
  'halal',
  'jain',
  'gluten-free',
  'nut-free',
  'alcohol-free',
] as const;

/** Returns selectable non-contingency budget priority categories for the event type. */
export function getPriorityOptions(eventType: EventType): { id: string; label: string }[] {
  const tpl =
    eventType === 'wedding'
      ? WEDDING_BUDGET_TEMPLATE
      : eventType === 'birthday'
        ? BIRTHDAY_BUDGET_TEMPLATE
        : COMMUNITY_BUDGET_TEMPLATE;
  return tpl
    .filter((entry) => !entry.isContingency)
    .map((entry) => ({ id: entry.categoryId, label: entry.label }));
}
