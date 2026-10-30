/**
 * Zod schemas for the Jashn domain model.
 * Types are derived via z.infer — zod is the single source of truth.
 * This file is pure: no React, no Next.js imports.
 */
import { z } from 'zod';
import { PLAN_SCHEMA_VERSION } from '../constants';

// ─────────────────────────────────────────────
// Primitive enums
// ─────────────────────────────────────────────

export const EventTypeSchema = z.enum(['wedding', 'birthday', 'community']);

export const CurrencyCodeSchema = z.enum([
  'INR',
  'USD',
  'EUR',
  'GBP',
  'AUD',
  'CAD',
  'SGD',
  'AED',
]);

export const VenueTypeSchema = z.enum(['indoor', 'outdoor', 'either']);

export const VibeTagSchema = z.enum([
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
]);

export const DietaryTagSchema = z.enum([
  'vegetarian',
  'vegan',
  'halal',
  'jain',
  'gluten-free',
  'nut-free',
  'alcohol-free',
]);

export const MilestonePhaseSchema = z.enum([
  'plan',
  'book',
  'prepare',
  'confirm',
  'event',
  'wrapup',
]);

export const VendorStatusSchema = z.enum([
  'todo',
  'researching',
  'contacted',
  'booked',
  'paid',
]);

export const IdeaCategorySchema = z.enum([
  'theme',
  'decor',
  'menu',
  'entertainment',
  'activity',
  'favor',
  'venue-style',
  'other',
]);

export const RefineOptionSchema = z.enum([
  'cheaper',
  'more-premium',
  'more-traditional',
  'more-modern',
  'more-eco-friendly',
  'kid-friendly',
  'lower-effort',
]);

export const CostTierSchema = z.enum(['low', 'medium', 'high']);
export const EffortTierSchema = z.enum(['low', 'medium', 'high']);

// ─────────────────────────────────────────────
// Budget category IDs
// ─────────────────────────────────────────────

export const WeddingBudgetCategoryIdSchema = z.enum([
  'venue',
  'catering',
  'photo-video',
  'decor-flowers',
  'attire-beauty',
  'entertainment-music',
  'invitations',
  'transport-stay',
  'ceremony-rituals',
  'favors-gifts',
  'contingency',
]);

export const BirthdayBudgetCategoryIdSchema = z.enum([
  'venue',
  'food-cake',
  'decor',
  'entertainment',
  'invitations',
  'favors',
  'photography',
  'supplies',
  'contingency',
]);

export const CommunityBudgetCategoryIdSchema = z.enum([
  'venue-permits',
  'food-refreshments',
  'sound-av-stage',
  'decor-signage',
  'activities',
  'publicity-printing',
  'safety-insurance',
  'volunteer-appreciation',
  'cleanup-waste',
  'contingency',
]);

export const BudgetCategoryIdSchema = z.union([
  WeddingBudgetCategoryIdSchema,
  BirthdayBudgetCategoryIdSchema,
  CommunityBudgetCategoryIdSchema,
]);

// ─────────────────────────────────────────────
// Vendor category IDs
// ─────────────────────────────────────────────

export const WeddingVendorCategoryIdSchema = z.enum([
  'venue',
  'catering',
  'photo-video',
  'decor-flowers',
  'attire-beauty',
  'entertainment-music',
  'invitations',
  'transport-stay',
  'officiant-rituals',
]);

export const BirthdayVendorCategoryIdSchema = z.enum([
  'venue',
  'food-cake',
  'decor',
  'entertainment',
  'photography',
  'favors',
]);

export const CommunityVendorCategoryIdSchema = z.enum([
  'venue-permits',
  'food-refreshments',
  'sound-av-stage',
  'activities',
  'safety-medical',
  'publicity-printing',
  'cleanup-waste',
]);

export const VendorCategoryIdSchema = z.union([
  WeddingVendorCategoryIdSchema,
  BirthdayVendorCategoryIdSchema,
  CommunityVendorCategoryIdSchema,
]);

// ─────────────────────────────────────────────
// Event brief — FR-1.x
// ─────────────────────────────────────────────

const today = new Date();
const maxDate = new Date(today);
maxDate.setFullYear(today.getFullYear() + 3);

export const EventBriefSchema = z
  .object({
    schemaVersion: z.literal(PLAN_SCHEMA_VERSION),
    eventType: EventTypeSchema,
    title: z.string().min(1).max(80),
    /** ISO 8601 date-only string 'YYYY-MM-DD' */
    eventDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD')
      .refine((s) => {
        const [y, m, d] = s.split('-').map(Number);
        if (!y || !m || !d) return false;
        // Check month range
        if (m < 1 || m > 12) return false;
        // Check day validity by comparing month of resulting date
        const dt = new Date(Date.UTC(y, m - 1, d));
        return dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
      }, 'Invalid calendar date (e.g. Feb 30 does not exist)'),
    guestCount: z.number().int().min(1).max(5000),
    currency: CurrencyCodeSchema,
    /** Amount in minor units (paise, cents). Must be positive integer. */
    totalBudgetMinor: z.number().int().positive().max(100_000_000_000),
    location: z.string().min(1).max(100),
    venueType: VenueTypeSchema,
    vibe: z.array(VibeTagSchema).max(5),
    styleNotes: z.string().max(300),
    priorities: z.array(BudgetCategoryIdSchema).max(3),
    constraints: z
      .object({
        dietary: z.array(DietaryTagSchema),
        accessibilityNeeds: z.boolean(),
        kidsPresent: z.boolean(),
        notes: z.string().max(300),
      })
      .strict(),
    honoreeAge: z.number().int().min(0).max(120).optional(),
  })
  .strict();

// ─────────────────────────────────────────────
// Budget
// ─────────────────────────────────────────────

export const BudgetLineSchema = z
  .object({
    id: z.string().min(1),
    categoryId: BudgetCategoryIdSchema,
    label: z.string().min(1).max(80),
    plannedMinor: z.number().int().min(0),
    actualMinor: z.number().int().min(0).nullable(),
    notes: z.string().max(200),
  })
  .strict();

// ─────────────────────────────────────────────
// Timeline
// ─────────────────────────────────────────────

export const MilestoneSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1).max(200),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    phase: MilestonePhaseSchema,
    done: z.boolean(),
    owner: z.string().max(40),
    source: z.enum(['template', 'assistant', 'user']),
    compressed: z.boolean(),
  })
  .strict();

export const RunOfShowItemSchema = z
  .object({
    id: z.string().min(1),
    time: z.string().regex(/^\d{2}:\d{2}$/),
    title: z.string().min(1).max(200),
  })
  .strict();

// ─────────────────────────────────────────────
// Vendors
// ─────────────────────────────────────────────

export const ContractCheckSchema = z
  .object({
    text: z.string().min(1).max(200),
    checked: z.boolean(),
  })
  .strict();

export const VendorCategorySchema = z
  .object({
    id: z.string().min(1),
    categoryId: VendorCategoryIdSchema,
    label: z.string().min(1).max(80),
    status: VendorStatusSchema,
    questions: z.array(z.string().min(1).max(400)),
    contractChecks: z.array(ContractCheckSchema),
    depositDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    notes: z.string().max(300),
  })
  .strict();

// ─────────────────────────────────────────────
// Ideas
// ─────────────────────────────────────────────

export const IdeaSchema = z
  .object({
    id: z.string().min(1),
    category: IdeaCategorySchema,
    title: z.string().min(3).max(80),
    description: z.string().min(10).max(400),
    whyItFits: z.string().min(10).max(200),
    costTier: CostTierSchema,
    effort: EffortTierSchema,
    budgetCategoryId: BudgetCategoryIdSchema,
    source: z.enum(['ai', 'curated']),
  })
  .strict();

// ─────────────────────────────────────────────
// Plan (top-level persisted object)
// ─────────────────────────────────────────────

export const PlanSchema = z
  .object({
    schemaVersion: z.literal(PLAN_SCHEMA_VERSION),
    id: z.string().min(1),
    createdAt: z.string(),
    updatedAt: z.string(),
    brief: EventBriefSchema,
    budget: z.array(BudgetLineSchema),
    timeline: z.array(MilestoneSchema),
    runOfShow: z.array(RunOfShowItemSchema),
    vendors: z.array(VendorCategorySchema),
    ideas: z.array(IdeaSchema),
    pinnedIdeaIds: z.array(z.string()),
    compressedTimeline: z.boolean(),
  })
  .strict();

// ─────────────────────────────────────────────
// AI response schemas (used in services)
// ─────────────────────────────────────────────

export const IdeasResponseSchema = z
  .object({
    ideas: z
      .array(
        z
          .object({
            category: IdeaCategorySchema,
            title: z.string().min(3).max(80),
            description: z.string().min(10).max(400),
            whyItFits: z.string().min(10).max(200),
            costTier: CostTierSchema,
            effort: EffortTierSchema,
            budgetCategoryId: BudgetCategoryIdSchema,
          })
          .strict(),
      )
      .min(6)
      .max(12),
  })
  .strict();

export const AssistResponseSchema = z
  .object({
    inScope: z.boolean(),
    reply: z.string().min(1).max(1500),
    suggestedTasks: z
      .array(
        z
          .object({
            title: z.string().min(3).max(80),
            weeksBeforeEvent: z.number().int().min(-4).max(60),
          })
          .strict(),
      )
      .max(5),
  })
  .strict();

// ─────────────────────────────────────────────
// Plan digest (sent to assistant)
// ─────────────────────────────────────────────

export const PlanDigestSchema = z
  .object({
    eventType: EventTypeSchema,
    daysToEvent: z.number().int(),
    guestCount: z.number().int().positive(),
    currency: CurrencyCodeSchema,
    totalBudgetMinor: z.number().int().positive(),
    budget: z.array(
      z
        .object({
          categoryId: BudgetCategoryIdSchema,
          plannedMinor: z.number().int().min(0),
          actualMinor: z.number().int().min(0).nullable(),
        })
        .strict(),
    ),
    upcoming: z.array(
      z
        .object({
          title: z.string(),
          dueDate: z.string(),
        })
        .strict(),
    ),
    overdueCount: z.number().int().min(0),
    vendorStatusCounts: z.record(z.string(), z.number().int().min(0)),
  });

export const BriefLiteSchema = EventBriefSchema.omit({ title: true }).strip();

// ─────────────────────────────────────────────
// API request schemas
// ─────────────────────────────────────────────

export const IdeasRequestSchema = z
  .object({
    brief: EventBriefSchema,
    refine: RefineOptionSchema.optional(),
    excludeTitles: z.array(z.string().max(80)).max(20).optional(),
    count: z.number().int().min(6).max(10).optional(),
  })
  .strict();

export const AssistRequestSchema = z
  .object({
    message: z.string().min(1).max(1000),
    history: z
      .array(
        z
          .object({
            role: z.enum(['user', 'assistant']),
            text: z.string().max(1000),
          })
          .strict(),
      )
      .max(10),
    digest: PlanDigestSchema,
    brief: BriefLiteSchema,
  })
  .strict();

