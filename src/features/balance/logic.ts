/**
 * Логика экрана «Баланс». Чистая: без Firestore и без React, проверяется
 * отдельно от интерфейса.
 *
 * Здесь то, чего нет в отчётах аналитики: единая лента операций (доходы и
 * расходы вместе), группировка по дням и живой остаток. Даты, суммы по месяцам
 * и разбивки берём из `@/features/analytics/logic`, чтобы не держать две
 * реализации одного и того же.
 */
import { isoDate } from '@/features/analytics/logic';
import type { Expense } from '@/features/expenses/types';
import type { Income } from '@/features/incomes/types';

export type OperationKind = 'income' | 'expense';

export type Operation = {
  /** Идентификатор документа в своей коллекции: expenses или incomes. */
  id: string;
  /** `kind:id` — ключ для списка: идентификаторы берутся из разных коллекций. */
  key: string;
  kind: OperationKind;
  /** Всегда положительная: направление задаёт `kind`, чтобы не путать учёт и показ. */
  amount: number;
  /** Название категории: оно уже денормализовано в самой записи. */
  title: string;
  icon: string;
  comment: string;
  date: Date;
};

export type DayGroup = {
  /** YYYY-MM-DD: ключ дня, он же ключ элемента в списке. */
  key: string;
  date: Date;
  operations: Operation[];
  income: number;
  expense: number;
};

export type Summary = {
  income: number;
  expense: number;
  /** Доходы минус расходы за период. */
  left: number;
};

export type FilterKind = 'all' | OperationKind;

export type CategoryOption = {
  /** `kind:title` — одна и та же подпись встречается и у дохода, и у расхода. */
  key: string;
  title: string;
  icon: string;
  kind: OperationKind;
};

export function categoryKey(kind: OperationKind, title: string): string {
  return `${kind}:${title}`;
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
  };
}

/** Доходы и расходы одной лентой: свежие сверху. */
export function toOperations(expenses: Expense[], incomes: Income[]): Operation[] {
  return [...expenses.map(fromExpense), ...incomes.map(fromIncome)].sort(
    (left, right) => right.date.getTime() - left.date.getTime(),
  );
}

/**
 * Группирует ленту по дням. Порядок сохраняется: на входе операции уже
 * отсортированы по убыванию даты, поэтому и дни идут от свежих к старым.
 */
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

/** Итоги периода: сколько пришло, сколько ушло и что осталось. */
export function summarize(operations: Operation[]): Summary {
  let income = 0;
  let expense = 0;

  for (const operation of operations) {
    if (operation.kind === 'income') income += operation.amount;
    else expense += operation.amount;
  }

  return { income, expense, left: income - expense };
}

/**
 * Живой остаток: начальный остаток из онбординга плюс все доходы минус все
 * расходы.
 *
 * Именно это значение показывают экраны. Поле `currentBalance` в профиле
 * хранит только начальную цифру — его никто не пересчитывает при добавлении
 * трат, поэтому показывать его напрямую нельзя: так и появлялся «застывший»
 * баланс, который врал после первой же операции.
 */
export function liveBalance(
  startingBalance: number | null,
  expenses: Expense[],
  incomes: Income[],
): number {
  const incomeTotal = incomes.reduce((sum, item) => sum + item.amount, 0);
  const expenseTotal = expenses.reduce((sum, item) => sum + item.amount, 0);

  return (startingBalance ?? 0) + incomeTotal - expenseTotal;
}

/** Категории, которые реально встречаются в ленте — из них собираем фильтр. */
export function categoryOptions(operations: Operation[]): CategoryOption[] {
  const options = new Map<string, CategoryOption>();

  for (const operation of operations) {
    const key = categoryKey(operation.kind, operation.title);
    if (options.has(key)) continue;

    options.set(key, {
      key,
      title: operation.title,
      icon: operation.icon,
      kind: operation.kind,
    });
  }

  return [...options.values()].sort((left, right) => left.title.localeCompare(right.title, 'ru'));
}

/** Фильтр ленты: по направлению операции и по категории. */
export function filterOperations(
  operations: Operation[],
  kind: FilterKind,
  category: string | null,
): Operation[] {
  return operations.filter((operation) => {
    if (kind !== 'all' && operation.kind !== kind) return false;
    if (category && categoryKey(operation.kind, operation.title) !== category) return false;
    return true;
  });
}
