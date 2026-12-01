import {
  expensesOfMonth,
  incomesOfMonth,
  monthlySeries as buildSeries,
  sumExpenses,
  sumIncomes,
  type MonthPoint,
} from '@/features/analytics/logic';
import type { Expense } from '@/features/expenses/types';
import type { Income } from '@/features/incomes/types';
import type { Language } from '@/i18n/types';
import { toCents } from '@/lib/format';

export type MonthSummary = {
  income: number;
  spent: number;
  subscriptionsCharged: number;
  outcome: number;
  left: number;
  planDiff: number | null;
};

export type MonthSummaryInput = {
  incomes: Income[];
  expenses: Expense[];
  plannedIncome: number | null;
  month: Date;
};

export function buildMonthSummary({
  incomes,
  expenses,
  plannedIncome,
  month,
}: MonthSummaryInput): MonthSummary {
  const monthExpenses = expensesOfMonth(expenses, month);
  const income = toCents(sumIncomes(incomesOfMonth(incomes, month)));
  const spent = toCents(sumExpenses(monthExpenses));

  const subscriptionsCharged = toCents(
    monthExpenses
      .filter((item) => item.source === 'subscription')
      .reduce((sum, item) => sum + item.amount, 0),
  );

  return {
    income,
    spent,
    subscriptionsCharged,
    outcome: spent,
    left: toCents(income - spent),
    planDiff: plannedIncome === null ? null : toCents(income - plannedIncome),
  };
}

export function monthlyOutcomeSeries(
  expenses: Expense[],
  months: number,
  selectedMonth: Date,
  language: Language = 'ru',
): MonthPoint[] {
  return buildSeries(expenses, months, selectedMonth, language);
}
