/**
 * Vendor checklist builder.
 *
 * Builds vendor categories from templates and applies constraint adapters.
 * Pure: no I/O, no random — idGen is injected.
 */
import type { EventBrief, VendorCategory } from './types';
import {
  WEDDING_VENDORS,
  BIRTHDAY_VENDORS,
  COMMUNITY_VENDORS,
} from '../data/vendor-templates';
import type { VendorTemplateCategory } from '../data/vendor-templates';
import type { VendorCategoryId } from './types';

type IdGen = () => string;

/** Returns vendor template for the event type. */
function getTemplate(
  eventType: EventBrief['eventType'],
): readonly VendorTemplateCategory<VendorCategoryId>[] {
  switch (eventType) {
    case 'wedding':
      return WEDDING_VENDORS as VendorTemplateCategory<VendorCategoryId>[];
    case 'birthday':
      return BIRTHDAY_VENDORS as VendorTemplateCategory<VendorCategoryId>[];
    case 'community':
      return COMMUNITY_VENDORS as VendorTemplateCategory<VendorCategoryId>[];
  }
}

/**
 * Builds the vendor checklist for a given event brief.
 * Implements FR-4.1, FR-4.6 (constraint adapters).
 *
 * @param brief - Validated event brief
 * @param idGen - Deterministic ID generator (injected)
 * @returns Array of vendor categories with questions and contract checks
 */
export function buildVendorChecklist(brief: EventBrief, idGen: IdGen): VendorCategory[] {
  const template = getTemplate(brief.eventType);

  return template.map((cat) => {
    const questions = [...cat.questions];
    const contractChecks = cat.contractChecks.map((text) => ({
      text,
      checked: false,
    }));

    // Constraint adapters — append questions where relevant
    applyConstraintAdapters(cat.categoryId, brief, questions);

    // De-duplicate questions (idempotency)
    const uniqueQuestions = [...new Set(questions)];

    return {
      id: idGen(),
      categoryId: cat.categoryId,
      label: cat.label,
      status: 'todo' as const,
      questions: uniqueQuestions,
      contractChecks,
      depositDueDate: null,
      notes: '',
    };
  });
}

function applyDietaryAndVenueAdapters(
  categoryId: VendorCategoryId,
  brief: EventBrief,
  questions: string[],
): void {
  const { constraints } = brief;
  const isCatering =
    categoryId === 'catering' ||
    categoryId === 'food-cake' ||
    categoryId === 'food-refreshments';
  if (isCatering && constraints.dietary.length > 0) {
    const tags = constraints.dietary.join(', ');
    questions.push(
      `How do you prevent cross-contamination for ${tags} requirements?`,
      `Will each dish be clearly labelled with allergen and dietary information?`,
    );
  }

  const isVenue = categoryId === 'venue' || categoryId === 'venue-permits';
  if (isVenue && constraints.accessibilityNeeds) {
    questions.push(
      'Is the entire venue step-free, including entrances, toilets and all activity areas?',
      'Are accessible parking spaces and drop-off points available close to the entrance?',
      'Are there accessible seating areas with clear sightlines throughout?',
      'Is there accessible signage in large print or Braille where relevant?',
    );
  }
}

function applyWeatherKidsAndCommunityAdapters(
  categoryId: VendorCategoryId,
  brief: EventBrief,
  questions: string[],
): void {
  const { constraints, venueType } = brief;
  const isVenue = categoryId === 'venue' || categoryId === 'venue-permits';
  const isEntertainment = categoryId === 'entertainment' || categoryId === 'activities';

  if (isVenue && venueType !== 'indoor') {
    questions.push(
      'What is the weather contingency plan if conditions deteriorate on the day?',
      'Is there a covered shelter or indoor backup available at the venue?',
      'Are power backup and weatherproofing available for any outdoor equipment?',
    );
  }

  if (constraints.kidsPresent && (isVenue || isEntertainment)) {
    questions.push(
      'Are there safe, enclosed areas for young children separate from vehicle access?',
      "What supervision ratio do you require or recommend for children's activities?",
      'Is there a quiet/calm space available for children who need a break from stimulation?',
    );
  }

  const isCommunityOrPermit =
    (brief.eventType === 'community' && categoryId === 'safety-medical') ||
    categoryId === 'venue-permits';
  if (isCommunityOrPermit) {
    const hasPhrase = questions.some((q) => q.includes('confirm with your local authority'));
    if (!hasPhrase) {
      questions.push(
        'Please confirm with your local authority all permit, safety and insurance requirements that apply to your specific event and location.',
      );
    }
  }
}

/**
 * Applies constraint-based question adapters in-place.
 * Implements FR-4.6.
 */
function applyConstraintAdapters(
  categoryId: VendorCategoryId,
  brief: EventBrief,
  questions: string[],
): void {
  applyDietaryAndVenueAdapters(categoryId, brief, questions);
  applyWeatherKidsAndCommunityAdapters(categoryId, brief, questions);
}
