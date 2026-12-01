import { isoDate } from '@/features/analytics/logic';
import type { Expense, ExpenseSource } from '@/features/expenses/types';
import type { Category } from '@/features/finance/model';
import type { Income } from '@/features/incomes/types';
import { presetLabel, type TranslationKey } from '@/i18n';
import { toCents } from '@/lib/format';

export type OperationKind = 'income' | 'expense';

export type Operation = {
  id: string;
  key: string;
  kind: OperationKind;
  amount: number;
  title: string;
  icon: string;
  comment: string;
  date: Date;
  categoryId: string | null;
  categoryKey: string | null;
  source: ExpenseSource | null;
  subscriptionId: string | null;
  pending: boolean;
};

export type DayGroup = {
  key: string;
  date: Date;
  operations: Operation[];
  income: number;
  expense: number;
};

export type FilterKind = 'all' | 'income' | 'expense' | 'subscription';

export function operationCategoryKey(operation: Operation): string {
  const id =
    operation.kind === 'income'
      ? operation.categoryKey ?? operation.title
      : operation.categoryId ?? operation.title;

  return `${operation.kind}:${id}`;
}

function fromExpense(expense: Expense): Operation {
  return {
    id: expense.id,
    key: `expense:${expense.id}`,
    kind: 'expense',
    amount: expense.amount,
    title: expense.categoryName,
    icon: expense.categoryIcon,
    comment: expense.comment,
    date: expense.spentAt,
    categoryId: expense.categoryId,
    categoryKey: null,
    source: expense.source,
    subscriptionId: expense.subscriptionId,
    pending: expense.pending,
  };
}

function fromIncome(income: Income): Operation {
  return {
    id: income.id,
    key: `income:${income.id}`,
    kind: 'income',
    amount: income.amount,
    title: income.categoryName,
    icon: income.categoryIcon,
    comment: income.comment,
    date: income.receivedAt,
    categoryId: null,
    categoryKey: income.categoryKey,
    source: null,
    subscriptionId: null,
    pending: income.pending,
  };
}

export function operationTitle(
  operation: Operation,
  categories: readonly Category[],
  t: (key: TranslationKey) => string,
): string {
  if (operation.kind === 'income') {
    return presetLabel(`income.${operation.categoryKey ?? ''}`, operation.title, t);
  }

  if (operation.source === 'subscription') return t('category.subscriptions');

  const presetKey =
    categories.find((category) => category.id === operation.categoryId)?.presetKey ?? null;

  return presetLabel(presetKey, operation.title, t);
}

export function toOperations(expenses: Expense[], incomes: Income[]): Operation[] {
  return [...expenses.map(fromExpense), ...incomes.map(fromIncome)].sort(
    (left, right) => right.date.getTime() - left.date.getTime(),
  );
}

export function groupByDay(operations: Operation[]): DayGroup[] {
  const groups = new Map<string, DayGroup>();

  for (const operation of operations) {
    const key = isoDate(operation.date);
    let group = groups.get(key);

    if (!group) {
      group = { key, date: operation.date, operations: [], income: 0, expense: 0 };
      groups.set(key, group);
    }

    group.operations.push(operation);
    if (operation.kind === 'income') group.income += operation.amount;
    else group.expense += operation.amount;
  }

  return [...groups.values()];
}

// Profile currentBalance stores only the initial onboarding balance; compute live balance dynamically and round to avoid -0.00.
export function liveBalance(
  startingBalance: number | null,
  expenses: Expense[],
  incomes: Income[],
): number {
  const incomeTotal = incomes.reduce((sum, item) => sum + item.amount, 0);
  const expenseTotal = expenses.reduce((sum, item) => sum + item.amount, 0);

  return toCents((startingBalance ?? 0) + incomeTotal - expenseTotal);
}

export function filterOperations(
  operations: Operation[],
  kind: FilterKind,
  category: string | null,
  query = '',
): Operation[] {
  const textNeedle = query.trim().toLowerCase();
  const compactQuery = textNeedle.replace(/\s+/g, '');
  const amountNeedle = compactQuery.replace(',', '.');
  const groupedAmountNeedle = compactQuery
    .replace(/(\d)[.,](\d{3})(?=[.,]|$)/g, '$1$2')
    .replace(',', '.');

  return operations.filter((operation) => {
    if (kind === 'subscription') {
      if (operation.kind !== 'expense' || operation.source !== 'subscription') return false;
    } else if (kind !== 'all' && operation.kind !== kind) {
      return false;
    }

    if (category && operationCategoryKey(operation) !== category) return false;
    if (!textNeedle) return true;

    const amountExact = operation.amount.toFixed(2);
    const amountShort = String(operation.amount);

    return (
      operation.title.toLowerCase().includes(textNeedle) ||
      operation.comment.toLowerCase().includes(textNeedle) ||
      amountExact.includes(amountNeedle) ||
      amountShort.includes(amountNeedle) ||
      amountExact.includes(groupedAmountNeedle) ||
      amountShort.includes(groupedAmountNeedle)
    );
  });
}
