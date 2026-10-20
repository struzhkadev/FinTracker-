/**
 * Планирование локальных напоминаний.
 *
 * Здесь нет ни одного нативного вызова: на вход — уже загруженные данные, на
 * выходе — список того, что нужно показать. Так логику можно проверить отдельно
 * от телефона, а служба доставки (./service) остаётся тонкой.
 *
 * Напоминания и куда они ведут:
 *   1. подписка списалась          → «Подписки»
 *   2. пробный период заканчивается → «Подписки»
 *   3. доступ по отменённой кончается → «Подписки»
 *   4. лимит по категории исчерпан  → «Аналитика»
 *   5. цель накоплена               → «Цели»
 *   6. срок цели подходит           → «Цели»
 *   7. свободные деньги ушли в минус → «Баланс»
 *   8. запись ждёт отправки давно   → «Баланс»
 *   9. «запиши траты за день»       → «Баланс»
 *  10. итоги недели                → «Аналитика»
 *  11. сверка остатка              → «Баланс»
 *
 * Правило «не чаще одного в день» обеспечивает `selectByDailyLimit`: у каждого
 * напоминания есть приоритет, и на один день остаётся самое важное.
 */
import type { Expense } from '@/features/expenses/types';
import type { Category, Goal } from '@/features/finance/model';
import type { Income } from '@/features/incomes/types';
import type { Subscription } from '@/features/subscriptions/types';
import { formatAmount, toCents } from '@/lib/format';

/** Куда ведёт нажатие на уведомление. */
export type NotificationTarget = '/subscriptions' | '/analytics' | '/goals' | '/balance';

export type PlannedNotification = {
  /** Ключ «уже отправлено»: по нему не повторяем одно и то же. */
  marker: string;
  title: string;
  body: string;
  target: NotificationTarget;
  /** null — показать сразу: событие уже произошло. Дата — назначить на будущее. */
  when: Date | null;
  /** Чем меньше число, тем важнее: при лимите «одно в день» побеждает меньшее. */
  priority: number;
};

export type NotificationInput = {
  expenses: Expense[];
  incomes: Income[];
  subscriptions: Subscription[];
  categories: Category[];
  goals: Goal[];
  /** Начальный остаток из профиля; null — не задан, считать «минус» нельзя. */
  startingBalance: number | null;
  /** Валюта профиля: цели в других валютах нельзя складывать с остатком. */
  currency: string;
  now: Date;
};

/** Приоритеты: списание и деньги важнее напоминаний о привычке. */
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

/** «2026-10-19» — ключ дня. */
function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** «2026-10» — ключ месяца. */
function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function isSameDay(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

/** Тот же день, но в 10:00 — время, когда уместно напомнить. */
function atTenAM(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 10, 0, 0, 0);
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** «2026-11-03» → дата. */
function parseIsoDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Списания, которые прошли сегодня. Одно уведомление на день. */
function planCharges(input: NotificationInput): PlannedNotification[] {
  const { expenses, now } = input;

  const charges = expenses.filter(
    (item) => item.source === 'subscription' && isSameDay(item.spentAt, now),
  );
  if (charges.length === 0) return [];

  const total = toCents(charges.reduce((sum, item) => sum + item.amount, 0));

  if (charges.length === 1) {
    const charge = charges[0];
    return [
      {
        marker: `charge:${dayKey(now)}`,
        title: 'Списание прошло',
        body: `${charge.categoryName || 'Подписка'} — ${formatAmount(charge.amount)}. Запись уже в журнале.`,
        target: '/subscriptions',
        when: null,
        priority: PRIORITY.charge,
      },
    ];
  }

  return [
    {
      marker: `charge:${dayKey(now)}`,
      title: 'Списания прошли',
      body: `${charges.length} подписки на ${formatAmount(total)}. Записи в журнале.`,
      target: '/subscriptions',
      when: null,
      priority: PRIORITY.charge,
    },
  ];
}

/** Пробный период: за день до того, как с подписки начнут списывать. */
function planTrials(input: NotificationInput): PlannedNotification[] {
  const { subscriptions, now } = input;
  const planned: PlannedNotification[] = [];

  for (const subscription of subscriptions) {
    if (!subscription.isTrial || subscription.isCancelled || subscription.isPaused) continue;
    if (subscription.price <= 0) continue;

    const when = atTenAM(new Date(subscription.nextPaymentAt.getTime() - DAY_MS));
    if (when.getTime() <= now.getTime()) continue;

    planned.push({
      marker: `trial:${subscription.id}:${dayKey(subscription.nextPaymentAt)}`,
      title: 'Пробный период заканчивается',
      body: `Завтра с «${subscription.name}» начнут списывать ${formatAmount(subscription.price)}.`,
      target: '/subscriptions',
      when,
      priority: PRIORITY.trial,
    });
  }

  return planned;
}

/** Отменённая подписка: оплаченный доступ заканчивается. */
function planAccessEnding(input: NotificationInput): PlannedNotification[] {
  const { subscriptions, now } = input;
  const planned: PlannedNotification[] = [];

  for (const subscription of subscriptions) {
    if (!subscription.isCancelled) continue;

    const when = atTenAM(new Date(subscription.endsAt.getTime() - DAY_MS));
    if (when.getTime() <= now.getTime()) continue;

    planned.push({
      marker: `access:${subscription.id}:${dayKey(subscription.endsAt)}`,
      title: 'Доступ заканчивается',
      body: `Завтра закончится доступ к «${subscription.name}» — подписка отменена.`,
      target: '/subscriptions',
      when,
      priority: PRIORITY.access,
    });
  }

  return planned;
}

/** Категории, где траты этого месяца дошли до лимита. */
function planLimits(input: NotificationInput): PlannedNotification[] {
  const { categories, expenses, now } = input;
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
      title: 'Лимит исчерпан',
      body: `«${category.name}»: ${formatAmount(spent)} из ${formatAmount(category.limit)} за месяц.`,
      target: '/analytics',
      when: null,
      priority: PRIORITY.limit,
    });
  }

  return planned;
}

/** Цели, которые уже накоплены. */
function planGoals(input: NotificationInput): PlannedNotification[] {
  return input.goals
    .filter((goal) => goal.targetAmount > 0 && goal.savedAmount >= goal.targetAmount)
    .map((goal) => ({
      marker: `goal:${goal.id}`,
      title: 'Цель накоплена',
      body: `«${goal.title}» — ${formatAmount(goal.savedAmount)} ${goal.currency}.`,
      target: '/goals' as const,
      when: null,
      priority: PRIORITY.goal,
    }));
}

/** Срок цели подходит: три дня до дедлайна и денег всё ещё не хватает. */
function planGoalDeadlines(input: NotificationInput): PlannedNotification[] {
  const { goals, now } = input;
  const planned: PlannedNotification[] = [];

  for (const goal of goals) {
    if (goal.targetAmount <= 0 || goal.savedAmount >= goal.targetAmount) continue;

    const deadline = parseIsoDate(goal.deadline);
    if (!deadline) continue;

    const when = atTenAM(new Date(deadline.getTime() - 3 * DAY_MS));
    if (when.getTime() <= now.getTime()) continue;

    const left = toCents(goal.targetAmount - goal.savedAmount);
    planned.push({
      marker: `deadline:${goal.id}:${goal.deadline}`,
      title: 'Срок цели подходит',
      body: `До «${goal.title}» три дня, осталось накопить ${formatAmount(left)} ${goal.currency}.`,
      target: '/goals',
      when,
      priority: PRIORITY.deadline,
    });
  }

  return planned;
}

/** Свободные деньги ушли в минус: остаток плюс доходы минус траты и цели. */
function planNegative(input: NotificationInput): PlannedNotification[] {
  const { expenses, incomes, goals, startingBalance, currency, now } = input;
  if (startingBalance === null) return [];

  const earned = incomes.reduce((sum, item) => sum + item.amount, 0);
  const spent = expenses.reduce((sum, item) => sum + item.amount, 0);
  // Только цели в валюте профиля: 100 долларов и 100 рублей — не 200.
  const savedInGoals = goals
    .filter((item) => item.currency === currency)
    .reduce((sum, item) => sum + item.savedAmount, 0);
  const free = toCents(startingBalance + earned - spent - savedInGoals);

  if (free >= 0) return [];

  return [
    {
      marker: `negative:${monthKey(now)}`,
      title: 'Свободные деньги в минусе',
      body: `Ушёл в минус на ${formatAmount(Math.abs(free))}: потрачено и отложено больше, чем есть.`,
      target: '/balance',
      when: null,
      priority: PRIORITY.negative,
    },
  ];
}

/** Запись висит в очереди больше суток: интернета нет долго. */
function planStalePending(input: NotificationInput): PlannedNotification[] {
  const { expenses, incomes, now } = input;
  const threshold = now.getTime() - DAY_MS;

  // Возраст считаем по времени создания записи, а не по дате траты: вчерашняя
  // запись за прошлую неделю создана вчера, и пугать ею не надо.
  const isStale = (pending: boolean, createdAt: Date | null, fallback: Date): boolean =>
    pending && (createdAt ?? fallback).getTime() < threshold;

  const stale = expenses.find((item) => isStale(item.pending, item.createdAt, item.spentAt));
  if (stale) {
    return [
      {
        marker: `pending:${stale.id}`,
        title: 'Запись ещё не отправлена',
        body: 'Расход сохранён на телефоне и ждёт интернета. Он не потеряется — уйдёт сам.',
        target: '/balance',
        when: null,
        priority: PRIORITY.pending,
      },
    ];
  }

  const staleIncome = incomes.find((item) =>
    isStale(item.pending, item.createdAt, item.receivedAt),
  );
  if (!staleIncome) return [];

  return [
    {
      marker: `pending:${staleIncome.id}`,
      title: 'Запись ещё не отправлена',
      body: 'Доход сохранён на телефоне и ждёт интернета. Он не потеряется — уйдёт сам.',
      target: '/balance',
      when: null,
      priority: PRIORITY.pending,
    },
  ];
}

/** Вечернее напоминание: сегодня ничего не записано. */
function planDailyReminder(input: NotificationInput): PlannedNotification[] {
  const { expenses, incomes, now } = input;

  const hasRecordsToday =
    expenses.some((item) => isSameDay(item.spentAt, now)) ||
    incomes.some((item) => isSameDay(item.receivedAt, now));

  // Записал что-то — напоминать не о чем.
  if (hasRecordsToday) return [];

  let when = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 20, 0, 0, 0);
  if (when.getTime() <= now.getTime()) when = new Date(when.getTime() + DAY_MS);

  return [
    {
      marker: `daily:${dayKey(when)}`,
      title: 'Запиши траты',
      body: 'Сегодня ещё ничего не записано. Полминуты — и картина месяца останется верной.',
      target: '/balance',
      when,
      priority: PRIORITY.daily,
    },
  ];
}

/** Ближайшее воскресенье, 18:00 — время недельной сводки. */
function nextSundayEvening(now: Date): Date {
  const result = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 18, 0, 0, 0);
  const daysUntilSunday = (7 - result.getDay()) % 7;

  result.setDate(result.getDate() + daysUntilSunday);
  if (result.getTime() <= now.getTime()) result.setDate(result.getDate() + 7);

  return result;
}

/** Сводка за неделю. */
function planWeekly(input: NotificationInput): PlannedNotification[] {
  const { expenses, incomes, now } = input;
  const when = nextSundayEvening(now);
  const weekAgo = new Date(when.getTime() - 7 * DAY_MS);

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

  return [
    {
      marker: `weekly:${dayKey(when)}`,
      title: 'Итоги недели',
      body: `Потрачено — ${formatAmount(toCents(spent))}, доход — ${formatAmount(toCents(earned))}.`,
      target: '/analytics',
      when,
      priority: PRIORITY.weekly,
    },
  ];
}

/** Раз в месяц: сверь реальный остаток с расчётным. */
function planRecheck(input: NotificationInput): PlannedNotification[] {
  const { now } = input;

  const firstOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1, 10, 0, 0, 0);

  return [
    {
      marker: `recheck:${monthKey(firstOfNextMonth)}`,
      title: 'Сверь остаток',
      body: 'Начался новый месяц. Сравни расчётный баланс с реальным — так цифры не разъедутся.',
      target: '/balance',
      when: firstOfNextMonth,
      priority: PRIORITY.recheck,
    },
  ];
}

/**
 * Оставляет не больше одного напоминания в день.
 *
 * Мгновенные события «происходят сегодня», поэтому день занимают по приоритету:
 * списание важнее напоминания записать траты. Будущие раскладываем по дням в
 * порядке даты, а из совпавших берём самое важное.
 */
export function selectByDailyLimit(
  planned: PlannedNotification[],
  now: Date = new Date(),
): PlannedNotification[] {
  const immediates = planned
    .filter((item) => item.when === null)
    .sort((left, right) => left.priority - right.priority);

  const futures = planned
    .filter((item): item is PlannedNotification & { when: Date } => item.when !== null)
    .filter((item) => item.when.getTime() > now.getTime())
    .sort((left, right) => left.when.getTime() - right.when.getTime() || left.priority - right.priority);

  const takenDays = new Set<string>();
  if (immediates.length > 0) takenDays.add(dayKey(now));

  const result: PlannedNotification[] = [...immediates];

  for (const item of futures) {
    const key = dayKey(item.when);
    if (takenDays.has(key)) continue;
    takenDays.add(key);
    result.push(item);
  }

  return result;
}

/** Всё, что нужно отправить по текущим данным. */
export function planNotifications(input: NotificationInput): PlannedNotification[] {
  const planned = [
    ...planCharges(input),
    ...planTrials(input),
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

  return selectByDailyLimit(planned, input.now);
}
