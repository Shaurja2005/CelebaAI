/**
 * Domain types derived from Zod schemas.
 * Import types from here, never redeclare them manually.
 * This file is pure: no React, no Next.js.
 */
import { z } from 'zod';
import {
  EventBriefSchema,
  BudgetLineSchema,
  MilestoneSchema,
  RunOfShowItemSchema,
  VendorCategorySchema,
  IdeaSchema,
  PlanSchema,
  PlanDigestSchema,
  BriefLiteSchema,
  EventTypeSchema,
  CurrencyCodeSchema,
  VenueTypeSchema,
  VibeTagSchema,
  DietaryTagSchema,
  MilestonePhaseSchema,
  VendorStatusSchema,
  IdeaCategorySchema,
  RefineOptionSchema,
  CostTierSchema,
  EffortTierSchema,
  BudgetCategoryIdSchema,
  VendorCategoryIdSchema,
  WeddingBudgetCategoryIdSchema,
  BirthdayBudgetCategoryIdSchema,
  CommunityBudgetCategoryIdSchema,
  WeddingVendorCategoryIdSchema,
  BirthdayVendorCategoryIdSchema,
  CommunityVendorCategoryIdSchema,
  IdeasResponseSchema,
  AssistResponseSchema,
  IdeasRequestSchema,
  AssistRequestSchema,
} from './schemas';

export type EventType = z.infer<typeof EventTypeSchema>;
export type CurrencyCode = z.infer<typeof CurrencyCodeSchema>;
export type VenueType = z.infer<typeof VenueTypeSchema>;
export type VibeTag = z.infer<typeof VibeTagSchema>;
export type DietaryTag = z.infer<typeof DietaryTagSchema>;
export type MilestonePhase = z.infer<typeof MilestonePhaseSchema>;
export type VendorStatus = z.infer<typeof VendorStatusSchema>;
export type IdeaCategory = z.infer<typeof IdeaCategorySchema>;
export type RefineOption = z.infer<typeof RefineOptionSchema>;
export type CostTier = z.infer<typeof CostTierSchema>;
export type EffortTier = z.infer<typeof EffortTierSchema>;

export type BudgetCategoryId = z.infer<typeof BudgetCategoryIdSchema>;
export type WeddingBudgetCategoryId = z.infer<typeof WeddingBudgetCategoryIdSchema>;
export type BirthdayBudgetCategoryId = z.infer<typeof BirthdayBudgetCategoryIdSchema>;
export type CommunityBudgetCategoryId = z.infer<typeof CommunityBudgetCategoryIdSchema>;

export type VendorCategoryId = z.infer<typeof VendorCategoryIdSchema>;
export type WeddingVendorCategoryId = z.infer<typeof WeddingVendorCategoryIdSchema>;
export type BirthdayVendorCategoryId = z.infer<typeof BirthdayVendorCategoryIdSchema>;
export type CommunityVendorCategoryId = z.infer<typeof CommunityVendorCategoryIdSchema>;

export type EventBrief = z.infer<typeof EventBriefSchema>;
export type BudgetLine = z.infer<typeof BudgetLineSchema>;
export type Milestone = z.infer<typeof MilestoneSchema>;
export type RunOfShowItem = z.infer<typeof RunOfShowItemSchema>;
export type VendorCategory = z.infer<typeof VendorCategorySchema>;
export type Idea = z.infer<typeof IdeaSchema>;
export type Plan = z.infer<typeof PlanSchema>;
export type PlanDigest = z.infer<typeof PlanDigestSchema>;
export type BriefLite = z.infer<typeof BriefLiteSchema>;

export type IdeasResponse = z.infer<typeof IdeasResponseSchema>;
export type AssistResponse = z.infer<typeof AssistResponseSchema>;
export type IdeasRequest = z.infer<typeof IdeasRequestSchema>;
export type AssistRequest = z.infer<typeof AssistRequestSchema>;

/** Budget summary computed on the client. */
export interface BudgetSummary {
  allocatedMinor: number;
  remainingMinor: number;
  spentMinor: number;
  overAllocated: boolean;
  overBudgetLineIds: string[];
  perGuestMinor: number;
  shareByCategory: Record<string, number>;
}
