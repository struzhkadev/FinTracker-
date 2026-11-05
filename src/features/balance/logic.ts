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
import type { Expense, ExpenseSource } from '@/features/expenses/types';
import type { Category } from '@/features/finance/model';
import type { Income } from '@/features/incomes/types';
import { presetLabel, type TranslationKey } from '@/i18n';
import { toCents } from '@/lib/format';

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
  /** Категория расхода — по ней находится ключ перевода пресета; null у дохода. */
  categoryId: string | null;
  /** Ключ источника дохода (`salary`, `gift`…); null у расхода. */
  categoryKey: string | null;
  /** Запись создал график подписки, а не человек; null у дохода. */
  source: ExpenseSource | null;
  /**
   * Подписка-источник списания: по ней ищем иконку сервиса в каталоге
   * (Spotify, ChatGPT). null — обычная запись.
   */
  subscriptionId: string | null;
  /** Запись ещё не подтверждена сервером — ждёт отправки. */
  pending: boolean;
};

export type DayGroup = {
  /** YYYY-MM-DD: ключ дня, он же ключ элемента в списке. */
  key: string;
  date: Date;
  operations: Operation[];
  income: number;
  expense: number;
};

/**
 * Фильтр ленты.
 *
 * `subscription` — не вид операции, а отбор по источнику: списания подписок
 * лежат в журнале обычными расходами, но пользователь хочет видеть их отдельно.
 */
export type FilterKind = 'all' | 'income' | 'expense' | 'subscription';

export type CategoryOption = {
  /** `kind:title` — одна и та же подпись встречается и у дохода, и у расхода. */
  key: string;
  title: string;
  icon: string;
  kind: OperationKind;
};

/**
 * Стабильный ключ категории для фильтра ленты.
 *
 * Берём id категории расхода или ключ источника дохода, а не отображаемое
 * название: название переводится, и ключ из него перестал бы совпадать после
 * смены языка — фильтр «залипал» бы и показывал пустой список.
 */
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

/**
 * Название операции на языке интерфейса.
 *
 * В записи лежит денормализованное название категории на языке ввода, поэтому
 * показывать его как есть нельзя: у пресета берём ключ перевода (у расхода —
 * из самой категории по `categoryId`, у дохода — из `categoryKey`), а если
 * ключа нет, возвращаем сохранённое название. Своя категория и старые записи
 * без ключа так и остаются текстом пользователя — он его и ввёл.
 */
export function operationTitle(
  operation: Operation,
  categories: readonly Category[],
  t: (key: TranslationKey) => string,
): string {
  if (operation.kind === 'income') {
    return presetLabel(`income.${operation.categoryKey ?? ''}`, operation.title, t);
  }

  // Списание подписки создаёт график, а не человек: это служебная категория.
  if (operation.source === 'subscription') return t('category.subscriptions');

  const presetKey =
    categories.find((category) => category.id === operation.categoryId)?.presetKey ?? null;

  return presetLabel(presetKey, operation.title, t);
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

  // Округление до копеек: суммы хранятся как float, и без него остаток мог
  // стать «−0,00 BYN» из-за накопленной погрешности.
  return toCents((startingBalance ?? 0) + incomeTotal - expenseTotal);
}

/** Категории, которые реально встречаются в ленте — из них собираем фильтр. */
export function categoryOptions(operations: Operation[]): CategoryOption[] {
  const options = new Map<string, CategoryOption>();

  for (const operation of operations) {
    const key = operationCategoryKey(operation);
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

/**
 * Фильтр ленты: направление, категория и поиск по названию, комментарию и сумме.
 *
 * Поиск идёт по уже загруженному списку, без запросов к базе: быстро и работает
 * офлайн. Ищем по цифрам тоже — «55» находит трату на 55,00.
 */
export function filterOperations(
  operations: Operation[],
  kind: FilterKind,
  category: string | null,
  query = '',
): Operation[] {
  const needle = query.trim().toLowerCase().replace('.', ',');

  return operations.filter((operation) => {
    if (kind === 'subscription') {
      // Списание подписки — это расход с источником `subscription`.
      if (operation.kind !== 'expense' || operation.source !== 'subscription') return false;
    } else if (kind !== 'all' && operation.kind !== kind) {
      return false;
    }

    if (category && operationCategoryKey(operation) !== category) return false;
    if (!needle) return true;

    // Сумма в двух видах: «55,50» и «55,5». Иначе запрос «55,50» не находил
    // запись на 55,5, хотя человек видит её на экране именно так.
    const amountExact = operation.amount.toFixed(2).replace('.', ',');
    const amountShort = String(operation.amount).replace('.', ',');

    return (
      operation.title.toLowerCase().includes(needle) ||
      operation.comment.toLowerCase().includes(needle) ||
      amountExact.includes(needle) ||
      amountShort.includes(needle)
    );
  });
}
