import type { EventType, CurrencyCode } from '@/lib/domain/types';

export interface FormState {
  eventType: EventType;
  title: string;
  eventDate: string;
  location: string;
  guestCount: string;
  currency: CurrencyCode;
  totalBudgetMajor: string;
  venueType: 'indoor' | 'outdoor' | 'either';
  vibe: string[];
  styleNotes: string;
  dietary: string[];
  accessibilityNeeds: boolean;
  kidsPresent: boolean;
  constraintNotes: string;
  honoreeAge: string;
}

export const INITIAL_FORM_STATE: FormState = {
  eventType: 'wedding',
  title: '',
  eventDate: '',
  location: '',
  guestCount: '',
  currency: 'INR',
  totalBudgetMajor: '',
  venueType: 'indoor',
  vibe: [],
  styleNotes: '',
  dietary: [],
  accessibilityNeeds: false,
  kidsPresent: false,
  constraintNotes: '',
  honoreeAge: '',
};

export const EVENT_TYPES: { value: EventType; label: string; emoji: string; desc: string }[] = [
  { value: 'wedding', label: 'Wedding', emoji: '💍', desc: 'Ceremony & reception planning' },
  { value: 'birthday', label: 'Birthday', emoji: '🎂', desc: 'Milestone or themed party' },
  { value: 'community', label: 'Community Event', emoji: '🏘️', desc: 'Festival, fair, or gathering' },
];

export const CURRENCIES: { value: CurrencyCode; label: string; symbol: string }[] = [
  { value: 'INR', label: 'Indian Rupee', symbol: '₹' },
  { value: 'USD', label: 'US Dollar', symbol: '$' },
  { value: 'EUR', label: 'Euro', symbol: '€' },
  { value: 'GBP', label: 'British Pound', symbol: '£' },
  { value: 'AUD', label: 'Australian Dollar', symbol: 'A$' },
  { value: 'CAD', label: 'Canadian Dollar', symbol: 'C$' },
  { value: 'SGD', label: 'Singapore Dollar', symbol: 'S$' },
  { value: 'AED', label: 'UAE Dirham', symbol: 'AED' },
];

export const VIBES = [
  'elegant', 'rustic', 'traditional', 'modern', 'playful',
  'minimalist', 'festive', 'eco-friendly', 'family-friendly', 'luxury', 'intimate', 'cultural',
] as const;

export const DIETARY_OPTIONS = [
  'vegetarian', 'vegan', 'halal', 'jain', 'gluten-free', 'nut-free', 'alcohol-free',
] as const;
