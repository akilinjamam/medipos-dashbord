import type { Plan, SubscriptionStatus } from '@/types/api';
import type { BadgeProps } from '@/components/ui/badge';

/** Mirrors server subscription.config — kept in sync for display only. */
export const PLAN_PRICES: Record<Plan, number> = {
  silver: 1000,
  gold: 2500,
  platinum: 5000,
};

export const USER_LIMIT: Record<Plan, number> = { silver: 3, gold: 10, platinum: 50 };

export const PLAN_NAME: Record<Plan, string> = {
  silver: 'Silver',
  gold: 'Gold',
  platinum: 'Platinum',
};

export const PLAN_TAGLINE: Record<Plan, string> = {
  silver: 'Single-branch billing & inventory essentials.',
  gold: 'Multi-branch, offline POS & SMS alerts.',
  platinum: 'Everything, plus BI, API access & white-labeling.',
};

/** Plans in upgrade order — drives the comparison grid and up/downgrade labels. */
export const PLAN_ORDER: Plan[] = ['silver', 'gold', 'platinum'];

export function planRank(plan: Plan): number {
  return PLAN_ORDER.indexOf(plan);
}

/** Headline feature bullets per plan (display copy mirroring PLAN_FEATURES). */
export const PLAN_FEATURE_LIST: Record<Plan, string[]> = {
  silver: ['1 branch', 'Up to 3 staff', 'Products, batches & billing', 'Basic reports'],
  gold: [
    'Up to 5 branches',
    'Up to 10 staff',
    'Offline POS + bulk sync',
    'SMS expiry/refill/due alerts',
  ],
  platinum: [
    'Unlimited branches',
    'Up to 50 staff',
    'Cross-branch transfers & BI',
    'API access + white-labeling',
    'Prescription history',
  ],
};

export const STATUS_LABEL: Record<SubscriptionStatus, string> = {
  active: 'Active',
  past_due: 'Past due',
  canceled: 'Canceled',
  trialing: 'Trialing',
};

export const STATUS_VARIANT: Record<SubscriptionStatus, NonNullable<BadgeProps['variant']>> = {
  active: 'success',
  past_due: 'warning',
  canceled: 'destructive',
  trialing: 'secondary',
};

/** Whole days from now until `date` (negative = past). */
export function daysUntil(date: string | undefined): number | undefined {
  if (!date) return undefined;
  const ms = new Date(date).getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

/**
 * Mirrors the server's `isSubscriptionLapsed` (requireActiveSubscription):
 * lapsed ⇔ canceled, or expiry strictly in the past. Not derived from
 * `daysUntil` — its Math.ceil rounds a same-day-expired subscription to 0.
 */
export function isLapsed(sub: {
  subscriptionStatus?: string;
  subscriptionExpiresAt?: string;
}): boolean {
  if (sub.subscriptionStatus === 'canceled') return true;
  return Boolean(
    sub.subscriptionExpiresAt && new Date(sub.subscriptionExpiresAt).getTime() < Date.now(),
  );
}
