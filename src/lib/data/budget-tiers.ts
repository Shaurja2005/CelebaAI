/**
 * Budget tier thresholds for deriving low/medium/high tier from per-guest budget.
 *
 * These are approximate and labelled as such — they are only used as a prompt
 * hint to Gemini, not for financial calculations. INR base values are used;
 * other currencies use illustrative multipliers. See DECISIONS.md for rationale.
 *
 * Tier: 'low' if perGuestMajor < lowThreshold, 'high' if >= highThreshold, else 'medium'.
 */
import type { CurrencyCode, CostTier } from '../domain/types';

interface TierThresholds {
  readonly low: number;
  readonly high: number;
}

/** Per-guest thresholds in major units per currency. */
const THRESHOLDS: Record<CurrencyCode, TierThresholds> = {
  INR: { low: 1_500, high: 5_000 },
  USD: { low: 18, high: 60 },
  EUR: { low: 17, high: 55 },
  GBP: { low: 14, high: 48 },
  AUD: { low: 27, high: 90 },
  CAD: { low: 24, high: 80 },
  SGD: { low: 24, high: 80 },
  AED: { low: 66, high: 220 },
};

/**
 * Derives a budget tier hint from total budget and guest count.
 * This is only used as a prompt hint — not for any financial logic.
 */
export function deriveBudgetTier(
  totalBudgetMinor: number,
  guestCount: number,
  currency: CurrencyCode,
): CostTier {
  if (guestCount <= 0) return 'medium';
  const perGuestMajor = totalBudgetMinor / 100 / guestCount;
  const thresholds = THRESHOLDS[currency];
  if (perGuestMajor < thresholds.low) return 'low';
  if (perGuestMajor >= thresholds.high) return 'high';
  return 'medium';
}
