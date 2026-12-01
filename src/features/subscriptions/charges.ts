import { atNoon } from '@/lib/date';

import { daysBetween } from './logic';
import type { Subscription } from './types';

const MAX_PERIODS = 60;

export type DuePlan = {
  dates: Date[];
  nextPaymentAt: Date;
  endsAt: Date;
  clearsTrial: boolean;
};

// Step from anchorDay (1-31) so a 31st billing date recovers after shorter months like February.
function dateWithAnchor(year: number, month: number, anchorDay: number): Date {
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(anchorDay, lastDay), 12);
}

export function stepFrom(date: Date, months: number, anchorDay: number): Date {
  const base = new Date(date.getFullYear(), date.getMonth() + months, 1);
  return dateWithAnchor(base.getFullYear(), base.getMonth(), anchorDay);
}

export function duePlan(subscription: Subscription, now: Date, maxPeriods = MAX_PERIODS): DuePlan {
  const stepMonths = subscription.period === 'month' ? 1 : 12;
  const anchorDay = subscription.anchorDay;

  let nextPaymentAt = atNoon(subscription.nextPaymentAt);
  let endsAt = atNoon(subscription.endsAt);
  const dates: Date[] = [];
  let clearsTrial = false;

  if (subscription.isCancelled || subscription.isPaused) {
    return { dates, nextPaymentAt, endsAt, clearsTrial };
  }

  for (let index = 0; index < maxPeriods; index += 1) {
    if (nextPaymentAt.getTime() > now.getTime()) break;

    dates.push(nextPaymentAt);
    if (subscription.isTrial && dates.length === 1) clearsTrial = true;

    nextPaymentAt = stepFrom(nextPaymentAt, stepMonths, anchorDay);
    endsAt = nextPaymentAt;
  }

  return { dates, nextPaymentAt, endsAt, clearsTrial };
}

// Fast-forward nextPaymentAt past now on resume so duePlan does not backfill paused months.
export function datesAfterResume(
  subscription: Subscription,
  now: Date,
): { nextPaymentAt: Date; endsAt: Date } | null {
  if (daysBetween(now, subscription.nextPaymentAt) > 0) return null;

  const today = atNoon(now);
  const isFuture = (date: Date) => daysBetween(now, date) > 0;

  let next: Date;

  if (subscription.period === 'month') {
    const candidate = dateWithAnchor(today.getFullYear(), today.getMonth(), subscription.anchorDay);
    next = isFuture(candidate)
      ? candidate
      : dateWithAnchor(today.getFullYear(), today.getMonth() + 1, subscription.anchorDay);
  } else {
    const month = subscription.nextPaymentAt.getMonth();
    const candidate = dateWithAnchor(today.getFullYear(), month, subscription.anchorDay);
    next = isFuture(candidate)
      ? candidate
      : dateWithAnchor(today.getFullYear() + 1, month, subscription.anchorDay);
  }

  return { nextPaymentAt: next, endsAt: next };
}
