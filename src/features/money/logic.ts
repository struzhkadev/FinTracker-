/**
 * Единый расчёт денег за месяц.
 *
 * Раньше каждый экран считал «сколько осталось» сам — и на один вопрос
 * получались три разные цифры: на Главной план минус траты, на Балансе факт без
 * подписок, в аналитике факт с подписками. Теперь формула одна и живёт здесь:
 *
 *   осталось = фактические доходы − (траты + списания подписок)
 *
 * Плановый доход в неё не входит: план — ориентир, а не поступление. Для сверки
 * плана с фактом в ответе есть `planDiff`.
 */
import {
  expensesOfMonth,
  incomesOfMonth,
  monthlySeries as buildSeries,
  subscriptionMonthlyTotal,
  sumExpenses,
  sumIncomes,
  type MonthPoint,
} from '@/features/analytics/logic';
import type { Expense } from '@/features/expenses/types';
import type { Income } from '@/features/incomes/types';
import { activeInMonth } from '@/features/subscriptions/logic';
import type { Subscription } from '@/features/subscriptions/types';
import type { Language } from '@/i18n/types';
import { toCents } from '@/lib/format';

export type MonthSummary = {
  /** Фактические поступления за месяц. */
  income: number;
  /** Записанные траты — включая списания подписок: это обычные записи. */
  spent: number;
  /** Сколько из трат месяца — списания подписок. */
  subscriptionsCharged: number;
  /** Подписки по графику: справочная цифра, в расходы не входит. */
  subscriptionsPlanned: number;
  /** `spent` — всё, что ушло за месяц. */
  outcome: number;
  /** `income − outcome`; отрицательное значение — перерасход. */
  left: number;
  /** `income − plannedIncome`; null, если план не задан. */
  planDiff: number | null;
};

export type MonthSummaryInput = {
  incomes: Income[];
  expenses: Expense[];
  subscriptions: Subscription[];
  /** Плановый доход из профиля; null — не указан. */
  plannedIncome: number | null;
  month: Date;
};

export function buildMonthSummary({
  incomes,
  expenses,
  subscriptions,
  plannedIncome,
  month,
}: MonthSummaryInput): MonthSummary {
  const monthExpenses = expensesOfMonth(expenses, month);
  const income = sumIncomes(incomesOfMonth(incomes, month));
  const spent = sumExpenses(monthExpenses);

  // Списания подписок лежат в журнале обычными расходами (см. planCharges),
  // поэтому в «ушло за месяц» они входят через spent, а не отдельным слагаемым.
  const subscriptionsCharged = monthExpenses
    .filter((item) => item.source === 'subscription')
    .reduce((sum, item) => sum + item.amount, 0);
  // А по графику считаем справочно: это план, а не факт.
  const subscriptionsPlanned = subscriptionMonthlyTotal(activeInMonth(subscriptions, month));

  return {
    income,
    spent,
    subscriptionsCharged,
    subscriptionsPlanned,
    outcome: spent,
    // Округляем до копеек: 0,30 − (0,10 + 0,20) даёт −5.5e−17, и приложение
    // показывало «перерасход 0,00 BYN».
    left: toCents(income - spent),
    planDiff: plannedIncome === null ? null : toCents(income - plannedIncome),
  };
}

/**
 * Ряд месяцев для графика «Динамика расходов».
 *
 * Считается той же формулой, что и цифра над графиком, — вместе с подписками.
 * Иначе столбик за месяц не сходился бы с «Расходами» в сводке.
 */
export function monthlyOutcomeSeries(
  expenses: Expense[],
  subscriptions: Subscription[],
  months: number,
  selectedMonth: Date,
  language: Language = 'ru',
): MonthPoint[] {
  return buildSeries(expenses, subscriptions, months, selectedMonth, language);
}
