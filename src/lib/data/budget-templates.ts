/**
 * Budget allocation templates per event type.
 * Weights are integer percentages that sum to 100 for each event type.
 * These are the BASE weights before priority adjustments.
 *
 * Why separate templates? Different events have fundamentally different
 * cost structures — a community event spends heavily on permits and safety,
 * while a wedding prioritizes catering and venue.
 */
import type {
  WeddingBudgetCategoryId,
  BirthdayBudgetCategoryId,
  CommunityBudgetCategoryId,
} from '../domain/types';

export interface BudgetTemplateEntry<T extends string> {
  readonly categoryId: T;
  readonly label: string;
  /** Base weight as integer percentage. All entries per type sum to 100. */
  readonly weight: number;
  readonly isContingency: boolean;
}

export type WeddingBudgetTemplate = BudgetTemplateEntry<WeddingBudgetCategoryId>[];
export type BirthdayBudgetTemplate = BudgetTemplateEntry<BirthdayBudgetCategoryId>[];
export type CommunityBudgetTemplate = BudgetTemplateEntry<CommunityBudgetCategoryId>[];

export const WEDDING_BUDGET_TEMPLATE: WeddingBudgetTemplate = [
  { categoryId: 'venue', label: 'Venue', weight: 22, isContingency: false },
  { categoryId: 'catering', label: 'Catering', weight: 28, isContingency: false },
  { categoryId: 'photo-video', label: 'Photography & Video', weight: 10, isContingency: false },
  { categoryId: 'decor-flowers', label: 'Decor & Flowers', weight: 8, isContingency: false },
  { categoryId: 'attire-beauty', label: 'Attire & Beauty', weight: 8, isContingency: false },
  {
    categoryId: 'entertainment-music',
    label: 'Entertainment & Music',
    weight: 6,
    isContingency: false,
  },
  { categoryId: 'invitations', label: 'Invitations & Stationery', weight: 2, isContingency: false },
  {
    categoryId: 'transport-stay',
    label: 'Transport & Accommodation',
    weight: 4,
    isContingency: false,
  },
  { categoryId: 'ceremony-rituals', label: 'Ceremony & Rituals', weight: 2, isContingency: false },
  { categoryId: 'favors-gifts', label: 'Favors & Gifts', weight: 2, isContingency: false },
  { categoryId: 'contingency', label: 'Contingency', weight: 8, isContingency: true },
] as const;

export const BIRTHDAY_BUDGET_TEMPLATE: BirthdayBudgetTemplate = [
  { categoryId: 'venue', label: 'Venue', weight: 20, isContingency: false },
  { categoryId: 'food-cake', label: 'Food & Cake', weight: 35, isContingency: false },
  { categoryId: 'decor', label: 'Decor', weight: 10, isContingency: false },
  { categoryId: 'entertainment', label: 'Entertainment', weight: 15, isContingency: false },
  { categoryId: 'invitations', label: 'Invitations', weight: 2, isContingency: false },
  { categoryId: 'favors', label: 'Return Favors', weight: 8, isContingency: false },
  { categoryId: 'photography', label: 'Photography', weight: 3, isContingency: false },
  { categoryId: 'supplies', label: 'Supplies & Extras', weight: 2, isContingency: false },
  { categoryId: 'contingency', label: 'Contingency', weight: 5, isContingency: true },
] as const;

export const COMMUNITY_BUDGET_TEMPLATE: CommunityBudgetTemplate = [
  { categoryId: 'venue-permits', label: 'Venue & Permits', weight: 15, isContingency: false },
  {
    categoryId: 'food-refreshments',
    label: 'Food & Refreshments',
    weight: 30,
    isContingency: false,
  },
  { categoryId: 'sound-av-stage', label: 'Sound, AV & Stage', weight: 12, isContingency: false },
  { categoryId: 'decor-signage', label: 'Decor & Signage', weight: 8, isContingency: false },
  { categoryId: 'activities', label: 'Activities & Programming', weight: 12, isContingency: false },
  {
    categoryId: 'publicity-printing',
    label: 'Publicity & Printing',
    weight: 6,
    isContingency: false,
  },
  { categoryId: 'safety-insurance', label: 'Safety & Insurance', weight: 5, isContingency: false },
  {
    categoryId: 'volunteer-appreciation',
    label: 'Volunteer Appreciation',
    weight: 4,
    isContingency: false,
  },
  {
    categoryId: 'cleanup-waste',
    label: 'Cleanup & Waste Management',
    weight: 3,
    isContingency: false,
  },
  { categoryId: 'contingency', label: 'Contingency', weight: 5, isContingency: true },
] as const;

// Validate at module load time that weights sum to 100
function assertWeightSum(name: string, template: BudgetTemplateEntry<string>[]): void {
  const sum = template.reduce((a, e) => a + e.weight, 0);
  if (sum !== 100) {
    throw new Error(`Budget template "${name}" weights sum to ${sum}, expected 100`);
  }
}

assertWeightSum('wedding', WEDDING_BUDGET_TEMPLATE);
assertWeightSum('birthday', BIRTHDAY_BUDGET_TEMPLATE);
assertWeightSum('community', COMMUNITY_BUDGET_TEMPLATE);
