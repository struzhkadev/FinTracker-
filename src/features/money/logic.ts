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

export type MonthSummary = {
  /** Фактические поступления за месяц. */
  income: number;
  /** Записанные траты. */
  spent: number;
  /** Списания подписок по графику. */
  subscriptions: number;
  /** `spent + subscriptions` — всё, что ушло за месяц. */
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
  const income = sumIncomes(incomesOfMonth(incomes, month));
  const spent = sumExpenses(expensesOfMonth(expenses, month));
  // Подписки берём только те, что действовали в этом месяце: иначе их стоимость
  // попадала и в прошлые месяцы, где подписок ещё не было.
  const subscriptionsTotal = subscriptionMonthlyTotal(activeInMonth(subscriptions, month));
  const outcome = spent + subscriptionsTotal;

  return {
    income,
    spent,
    subscriptions: subscriptionsTotal,
    outcome,
    left: income - outcome,
    planDiff: plannedIncome === null ? null : income - plannedIncome,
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
): MonthPoint[] {
  return buildSeries(expenses, subscriptions, months, selectedMonth);
}
