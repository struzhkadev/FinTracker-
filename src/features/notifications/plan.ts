import { upcomingCharges } from '@/features/analytics/logic';
import { liveBalance } from '@/features/balance/logic';
import type { Expense } from '@/features/expenses/types';
import type { Category, Goal } from '@/features/finance/model';
import type { Income } from '@/features/incomes/types';
import type { Subscription } from '@/features/subscriptions/types';
import { presetLabel, translate } from '@/i18n';
import { formatPlural } from '@/i18n/plurals';
import type { Language } from '@/i18n/types';
import { endOfMonth, fromIsoDate, isSameDay, toIsoDate } from '@/lib/date';
import { formatDayAndMonth, formatMoney, toCents } from '@/lib/format';

export type NotificationTarget = '/subscriptions' | '/analytics' | '/goals' | '/balance';

export type PlannedNotification = {
  marker: string;
  title: string;
  body: string;
  target: NotificationTarget;
  when: Date | null;
  priority: number;
};

export type NotificationInput = {
  expenses: Expense[];
  incomes: Income[];
  subscriptions: Subscription[];
  categories: Category[];
  goals: Goal[];
  startingBalance: number | null;
  currency: string;
  language: Language;
  now: Date;
  isSent?: (marker: string) => boolean;
  pendingFirstSeen?: (id: string) => Date;
};

const PRIORITY = {
  charge: 10,
  trial: 20,
  access: 30,
  limit: 40,
  goal: 50,
  negative: 60,
  deadline: 70,
  pending: 80,
  daily: 90,
  weekly: 95,
  recheck: 97,
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function atTimeOnOffset(date: Date, offsetDays: number, hour: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offsetDays, hour, 0, 0, 0);
}

function planCharges(input: NotificationInput): PlannedNotification[] {
  const { expenses, now, language, currency } = input;

  const charges = expenses.filter(
    (item) => item.source === 'subscription' && isSameDay(item.spentAt, now),
  );
  if (charges.length === 0) return [];

  const total = toCents(charges.reduce((sum, item) => sum + item.amount, 0));

  if (charges.length === 1) {
    const charge = charges[0];
    return [
      {
        marker: `charge:${toIsoDate(now)}`,
        title: translate(language, 'notifications.charge.title'),
        body: translate(language, 'notifications.charge.body', {
          name: charge.comment || translate(language, 'category.subscriptions'),
          amount: formatMoney(charge.amount, currency, language),
        }),
        target: '/subscriptions',
        when: null,
        priority: PRIORITY.charge,
      },
    ];
  }

  return [
    {
      marker: `charge:${toIsoDate(now)}`,
      title: translate(language, 'notifications.charges.title'),
      body: translate(language, 'notifications.charges.body', {
        count: formatPlural('subscriptions', charges.length, language),
        amount: formatMoney(total, currency, language),
      }),
      target: '/subscriptions',
      when: null,
      priority: PRIORITY.charge,
    },
  ];
}

function planUpcomingCharges(input: NotificationInput): PlannedNotification[] {
  const { subscriptions, now, language, currency } = input;
  const planned: PlannedNotification[] = [];

  for (const subscription of subscriptions) {
    if (subscription.isCancelled || subscription.isPaused || subscription.isTrial) continue;
    if (subscription.price <= 0) continue;

    const payment = subscription.nextPaymentAt;
    if (payment.getTime() <= now.getTime()) continue;

    const reminderAt = atTimeOnOffset(payment, -subscription.reminderDays, 10);
    const when = reminderAt.getTime() > now.getTime() ? reminderAt : null;

    planned.push({
      marker: `upcoming:${subscription.id}:${toIsoDate(payment)}`,
      title: translate(language, 'notifications.upcoming.title'),
      body: translate(language, 'notifications.upcoming.body', {
        name: subscription.name,
        amount: formatMoney(subscription.price, currency, language),
        date: formatDayAndMonth(payment, language),
      }),
      target: '/subscriptions',
      when,
      priority: PRIORITY.trial,
    });
  }

  return planned;
}

function planTrials(input: NotificationInput): PlannedNotification[] {
  const { subscriptions, now, language, currency } = input;
  const planned: PlannedNotification[] = [];

  for (const subscription of subscriptions) {
    if (!subscription.isTrial || subscription.isCancelled || subscription.isPaused) continue;
    if (subscription.price <= 0) continue;

    const when = atTimeOnOffset(subscription.nextPaymentAt, -1, 10);
    if (when.getTime() <= now.getTime()) continue;

    planned.push({
      marker: `trial:${subscription.id}:${toIsoDate(subscription.nextPaymentAt)}`,
      title: translate(language, 'notifications.trial.title'),
      body: translate(language, 'notifications.trial.body', {
        name: subscription.name,
        amount: formatMoney(subscription.price, currency, language),
      }),
      target: '/subscriptions',
      when,
      priority: PRIORITY.trial,
    });
  }

  return planned;
}

function planAccessEnding(input: NotificationInput): PlannedNotification[] {
  const { subscriptions, now, language } = input;
  const planned: PlannedNotification[] = [];

  for (const subscription of subscriptions) {
    if (!subscription.isCancelled) continue;

    const when = atTimeOnOffset(subscription.endsAt, -1, 10);
    if (when.getTime() <= now.getTime()) continue;

    planned.push({
      marker: `access:${subscription.id}:${toIsoDate(subscription.endsAt)}`,
      title: translate(language, 'notifications.access.title'),
      body: translate(language, 'notifications.access.body', { name: subscription.name }),
      target: '/subscriptions',
      when,
      priority: PRIORITY.access,
    });
  }

  return planned;
}

function planLimits(input: NotificationInput): PlannedNotification[] {
  const { categories, expenses, now, language, currency } = input;
  const month = monthKey(now);

  const spentByCategory = new Map<string, number>();
  for (const expense of expenses) {
    if (monthKey(expense.spentAt) !== month) continue;
    spentByCategory.set(
      expense.categoryId,
      (spentByCategory.get(expense.categoryId) ?? 0) + expense.amount,
    );
  }

  const planned: PlannedNotification[] = [];

  for (const category of categories) {
    if (category.kind !== 'expense' || !category.limit || category.limit <= 0) continue;

    const spent = toCents(spentByCategory.get(category.id) ?? 0);
    if (spent < category.limit) continue;

    planned.push({
      marker: `limit:${category.id}:${month}`,
      title: translate(language, 'notifications.limit.title'),
      body: translate(language, 'notifications.limit.body', {
        name: presetLabel(category.presetKey, category.name, (key) =>
          translate(language, key),
        ),
        spent: formatMoney(spent, currency, language),
        limit: formatMoney(category.limit, currency, language),
      }),
      target: '/analytics',
      when: null,
      priority: PRIORITY.limit,
    });
  }

  return planned;
}

function planGoals(input: NotificationInput): PlannedNotification[] {
  const { language } = input;

  return input.goals
    .filter((goal) => goal.targetAmount > 0 && goal.savedAmount >= goal.targetAmount)
    .map((goal) => ({
      marker: `goal:${goal.id}`,
      title: translate(language, 'notifications.goal.title'),
      body: translate(language, 'notifications.goal.body', {
        title: goal.title,
        amount: formatMoney(goal.savedAmount, goal.currency, language),
      }),
      target: '/goals' as const,
      when: null,
      priority: PRIORITY.goal,
    }));
}

function planGoalDeadlines(input: NotificationInput): PlannedNotification[] {
  const { goals, now, language } = input;
  const planned: PlannedNotification[] = [];

  for (const goal of goals) {
    if (goal.targetAmount <= 0 || goal.savedAmount >= goal.targetAmount) continue;

    const deadline = fromIsoDate(goal.deadline);
    if (!deadline) continue;

    const when = atTimeOnOffset(deadline, -3, 10);
    if (when.getTime() <= now.getTime()) continue;

    const left = toCents(goal.targetAmount - goal.savedAmount);
    planned.push({
      marker: `deadline:${goal.id}:${goal.deadline}`,
      title: translate(language, 'notifications.goalDeadline.title'),
      body: translate(language, 'notifications.goalDeadline.body', {
        title: goal.title,
        amount: formatMoney(left, goal.currency, language),
      }),
      target: '/goals',
      when,
      priority: PRIORITY.deadline,
    });
  }

  return planned;
}

function planNegative(input: NotificationInput): PlannedNotification[] {
  const { expenses, incomes, goals, subscriptions, startingBalance, currency, now, language } = input;
  if (startingBalance === null) return [];

  const balance = liveBalance(startingBalance, expenses, incomes);
  const savedInGoals = goals
    .filter((item) => item.currency === currency)
    .reduce((sum, item) => sum + item.savedAmount, 0);
  const monthEnd = endOfMonth(now);
  const upcoming = upcomingCharges(subscriptions, now, monthEnd).total;
  const free = toCents(balance - savedInGoals - upcoming);

  if (free >= 0) return [];

  return [
    {
      marker: `negative:${monthKey(now)}`,
      title: translate(language, 'notifications.negative.title'),
      body: translate(language, 'notifications.negative.body', {
        amount: formatMoney(Math.abs(free), currency, language),
      }),
      target: '/balance',
      when: null,
      priority: PRIORITY.negative,
    },
  ];
}

function planStalePending(input: NotificationInput): PlannedNotification[] {
  const { expenses, incomes, now, language, pendingFirstSeen } = input;
  const threshold = now.getTime() - DAY_MS;

  const isStale = (id: string, pending: boolean, createdAt: Date | null): boolean => {
    if (!pending) return false;
    const seenAt = createdAt ?? pendingFirstSeen?.(id) ?? now;
    return seenAt.getTime() < threshold;
  };

  const stale = expenses.find((item) => isStale(item.id, item.pending, item.createdAt));
  if (stale) {
    return [
      {
        marker: `pending:${stale.id}`,
        title: translate(language, 'notifications.pending.title'),
        body: translate(language, 'notifications.pending.expenseBody'),
        target: '/balance',
        when: null,
        priority: PRIORITY.pending,
      },
    ];
  }

  const staleIncome = incomes.find((item) => isStale(item.id, item.pending, item.createdAt));
  if (!staleIncome) return [];

  return [
    {
      marker: `pending:${staleIncome.id}`,
      title: translate(language, 'notifications.pending.title'),
      body: translate(language, 'notifications.pending.incomeBody'),
      target: '/balance',
      when: null,
      priority: PRIORITY.pending,
    },
  ];
}

function planDailyReminder(input: NotificationInput): PlannedNotification[] {
  const { expenses, incomes, now, language } = input;

  const hasRecordsToday =
    expenses.some((item) => isSameDay(item.spentAt, now)) ||
    incomes.some((item) => isSameDay(item.receivedAt, now));

  if (hasRecordsToday) return [];

  let when = atTimeOnOffset(now, 0, 20);
  if (when.getTime() <= now.getTime()) when = atTimeOnOffset(now, 1, 20);

  return [
    {
      marker: `daily:${toIsoDate(when)}`,
      title: translate(language, 'notifications.daily.title'),
      body: translate(language, 'notifications.daily.body'),
      target: '/balance',
      when,
      priority: PRIORITY.daily,
    },
  ];
}

function nextSundayEvening(now: Date): Date {
  const daysUntilSunday = (7 - now.getDay()) % 7;
  const result = atTimeOnOffset(now, daysUntilSunday, 18);
  if (result.getTime() <= now.getTime()) {
    return atTimeOnOffset(result, 7, 18);
  }
  return result;
}

function planWeekly(input: NotificationInput): PlannedNotification[] {
  const { expenses, incomes, now, language, currency } = input;
  const when = nextSundayEvening(now);
  const weekAgo = atTimeOnOffset(when, -7, 18);

  const spent = expenses
    .filter(
      (item) => item.spentAt.getTime() >= weekAgo.getTime() && item.spentAt.getTime() < when.getTime(),
    )
    .reduce((sum, item) => sum + item.amount, 0);

  const earned = incomes
    .filter(
      (item) =>
        item.receivedAt.getTime() >= weekAgo.getTime() && item.receivedAt.getTime() < when.getTime(),
    )
    .reduce((sum, item) => sum + item.amount, 0);

  if (spent === 0 && earned === 0) return [];

  return [
    {
      marker: `weekly:${toIsoDate(when)}`,
      title: translate(language, 'notifications.weekly.title'),
      body: translate(language, 'notifications.weekly.body', {
        spent: formatMoney(toCents(spent), currency, language),
        earned: formatMoney(toCents(earned), currency, language),
      }),
      target: '/analytics',
      when,
      priority: PRIORITY.weekly,
    },
  ];
}

function planRecheck(input: NotificationInput): PlannedNotification[] {
  const { now, language } = input;

  const firstOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1, 10, 0, 0, 0);

  return [
    {
      marker: `recheck:${monthKey(firstOfNextMonth)}`,
      title: translate(language, 'notifications.recheck.title'),
      body: translate(language, 'notifications.recheck.body'),
      target: '/balance',
      when: firstOfNextMonth,
      priority: PRIORITY.recheck,
    },
  ];
}

function selectByDailyLimit(
  planned: PlannedNotification[],
  now: Date = new Date(),
  isSent?: (marker: string) => boolean,
): PlannedNotification[] {
  const unsentImmediates = planned
    .filter((item) => item.when === null && !(isSent?.(item.marker) ?? false))
    .sort((left, right) => left.priority - right.priority);

  const takenDays = new Set<string>();
  const result: PlannedNotification[] = [];

  if (unsentImmediates.length > 0) {
    result.push(unsentImmediates[0]);
    takenDays.add(toIsoDate(now));
  }

  const futuresByDay = new Map<string, (PlannedNotification & { when: Date })[]>();
  for (const item of planned) {
    if (item.when === null || item.when.getTime() <= now.getTime()) continue;
    const key = toIsoDate(item.when);
    if (takenDays.has(key)) continue;
    const bucket = futuresByDay.get(key) ?? [];
    bucket.push(item as PlannedNotification & { when: Date });
    futuresByDay.set(key, bucket);
  }

  const orderedDays = [...futuresByDay.keys()].sort();
  for (const key of orderedDays) {
    const candidates = futuresByDay.get(key)!;
    candidates.sort(
      (left, right) =>
        left.priority - right.priority || left.when.getTime() - right.when.getTime(),
    );
    result.push(candidates[0]);
  }

  return result;
}

export function planNotifications(input: NotificationInput): PlannedNotification[] {
  const planned = [
    ...planCharges(input),
    ...planTrials(input),
    ...planUpcomingCharges(input),
    ...planAccessEnding(input),
    ...planLimits(input),
    ...planGoals(input),
    ...planGoalDeadlines(input),
    ...planNegative(input),
    ...planStalePending(input),
    ...planDailyReminder(input),
    ...planWeekly(input),
    ...planRecheck(input),
  ];

  return selectByDailyLimit(planned, input.now, input.isSent);
}
