import { translate, type TranslationKey } from '@/i18n';
import type { Language } from '@/i18n/types';
import { endOfMonth, startOfMonth } from '@/lib/date';
import { formatDays, formatFullDate, toCents } from '@/lib/format';

import type {
  Subscription,
  SubscriptionCategory,
  SubscriptionStatus,
} from './types';

export type CategoryFilter = 'all' | SubscriptionCategory | 'archive';

export const CATEGORY_OPTIONS: readonly { value: CategoryFilter; labelKey: TranslationKey }[] = [
  { value: 'all', labelKey: 'subscriptions.category.all' },
  { value: 'entertainment', labelKey: 'subscriptions.category.entertainment' },
  { value: 'software', labelKey: 'subscriptions.category.software' },
  { value: 'health', labelKey: 'subscriptions.category.health' },
  { value: 'other', labelKey: 'subscriptions.category.other' },
  { value: 'archive', labelKey: 'subscriptions.category.archive' },
];

export const SUBSCRIPTION_CATEGORIES: readonly SubscriptionCategory[] = [
  'entertainment',
  'software',
  'health',
  'other',
];

export const CATEGORY_LABELS: Record<SubscriptionCategory, TranslationKey> = {
  entertainment: 'subscriptions.category.entertainment',
  software: 'subscriptions.category.software',
  health: 'subscriptions.category.health',
  other: 'subscriptions.category.other',
};

export const SOON_THRESHOLD_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

// Use Date.UTC to avoid DST/time-of-day off-by-one errors.
export function daysBetween(from: Date, to: Date): number {
  const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const end = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((end - start) / DAY_MS);
}

export function monthlyCost(subscription: Subscription): number {
  return subscription.period === 'month'
    ? subscription.price
    : toCents(subscription.price / 12);
}

export function isBillable(subscription: Subscription): boolean {
  return !subscription.isCancelled && !subscription.isPaused && !subscription.isTrial;
}

export function summarize(list: Subscription[]): { activeCount: number; monthlyTotal: number } {
  const billable = list.filter(isBillable);
  const activeCount = list.filter((item) => !item.isCancelled && !item.isPaused).length;

  return {
    activeCount,
    monthlyTotal: toCents(billable.reduce((sum, item) => sum + monthlyCost(item), 0)),
  };
}

export function activeInMonth(list: Subscription[], month: Date): Subscription[] {
  const start = startOfMonth(month).getTime();
  const end = endOfMonth(month).getTime();

  return list.filter((subscription) => {
    if (subscription.createdAt && subscription.createdAt.getTime() > end) return false;
    return subscription.endsAt.getTime() >= start;
  });
}

export function statusOf(subscription: Subscription, now: Date): SubscriptionStatus {
  if (subscription.isCancelled) return 'cancelled';
  if (subscription.isPaused) return 'paused';
  if (daysBetween(now, subscription.endsAt) < 0) return 'expired';
  return daysBetween(now, subscription.nextPaymentAt) <= SOON_THRESHOLD_DAYS ? 'soon' : 'active';
}

function periodDays(subscription: Subscription): number {
  const end = subscription.endsAt;
  const monthsBack = subscription.period === 'month' ? 1 : 12;
  const previousMonth = new Date(end.getFullYear(), end.getMonth() - monthsBack, 1);
  const daysInThatMonth = new Date(
    previousMonth.getFullYear(),
    previousMonth.getMonth() + 1,
    0,
  ).getDate();
  const start = new Date(
    previousMonth.getFullYear(),
    previousMonth.getMonth(),
    Math.min(subscription.anchorDay || end.getDate(), daysInThatMonth),
  );

  return Math.max(1, daysBetween(start, end));
}

export function remainingShare(subscription: Subscription, now: Date): number {
  const left = Math.max(0, daysBetween(now, subscription.endsAt));
  return Math.min(1, left / periodDays(subscription));
}

export function chargeHint(
  subscription: Subscription,
  now: Date,
  language: Language = 'ru',
): string {
  if (subscription.isCancelled) {
    return translate(language, 'subscriptions.card.accessUntil', {
      date: formatFullDate(subscription.endsAt, language),
    });
  }

  if (subscription.isPaused) return translate(language, 'subscriptions.card.paused');

  if (subscription.isTrial) {
    return translate(language, 'subscriptions.card.trialUntil', {
      date: formatFullDate(subscription.endsAt, language),
    });
  }

  const left = daysBetween(now, subscription.nextPaymentAt);
  if (left < 0) return translate(language, 'subscriptions.card.expired');
  if (left === 0) return translate(language, 'subscriptions.card.chargeToday');

  return translate(language, 'subscriptions.card.chargeIn', {
    days: formatDays(left, language),
  });
}

export function filterByCategory(
  list: Subscription[],
  category: CategoryFilter,
): Subscription[] {
  if (category === 'all' || category === 'archive') return list;
  return list.filter((item) => item.category === category);
}

export function isArchived(subscription: Subscription, now: Date): boolean {
  return subscription.isCancelled && daysBetween(now, subscription.endsAt) < 0;
}

function byName(a: Subscription, b: Subscription): number {
  if (a.name === b.name) return 0;
  return a.name < b.name ? -1 : 1;
}

// Avoid localeCompare on Hermes; tie-break by name for stable React renders.
export function sortSubscriptions(list: Subscription[]): Subscription[] {
  return [...list].sort((a, b) => {
    if (a.isCancelled !== b.isCancelled) return a.isCancelled ? 1 : -1;
    if (a.isPaused !== b.isPaused) return a.isPaused ? 1 : -1;
    return a.nextPaymentAt.getTime() - b.nextPaymentAt.getTime() || byName(a, b);
  });
}
