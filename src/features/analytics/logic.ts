/**
 * Логика страницы аналитики: разбивка по категориям, динамика, прогноз,
 * сравнение месяцев, средний чек, календарь списаний и экспорт.
 *
 * Здесь только чистые функции — ни одного хука и ни одного обращения к Firestore.
 * Данные приходят аргументами, поэтому каждую функцию можно проверить отдельно,
 * а страница остаётся тонкой.
 */
import { isBillable, monthlyCost } from '@/features/subscriptions/logic';
import type { Subscription } from '@/features/subscriptions/types';
import type { Expense } from '@/features/expenses/types';
import type { Income } from '@/features/incomes/types';

/** Сокращения для оси графиков. */
export const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
] as const;

const MONTHS_NOMINATIVE = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
] as const;

/** «в октябре», «в сентябре» — для сравнения месяцев. */
const MONTHS_PREPOSITIONAL = [
  'январе',
  'феврале',
  'марте',
  'апреле',
  'мае',
  'июне',
  'июле',
  'августе',
  'сентябре',
  'октябре',
  'ноябре',
  'декабре',
] as const;

/** Ключ слайса подписок в разбивке по категориям. */
const SUBSCRIPTIONS_SLICE = '__subscriptions__';

// ─── Даты ────────────────────────────────────────────────────────────────────

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/** Сдвиг на месяцы от первого числа: так 31-е не «перепрыгивает» через месяц. */
export function shiftMonth(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function isSameMonth(left: Date, right: Date): boolean {
  return left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth();
}

/** «Октябрь 2026» — заголовок выбранного месяца. */
export function monthTitle(date: Date): string {
  return `${MONTHS_NOMINATIVE[date.getMonth()]} ${date.getFullYear()}`;
}

/** «2026-10-05» — только для экспорта, чтобы таблицу читали любые редакторы. */
export function isoDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// ─── Базовые суммы ───────────────────────────────────────────────────────────

export function expensesOfMonth(expenses: Expense[], month: Date): Expense[] {
  return expenses.filter((expense) => isSameMonth(expense.spentAt, month));
}

export function sumExpenses(expenses: Expense[]): number {
  return expenses.reduce((sum, expense) => sum + expense.amount, 0);
}

/**
 * Стоимость подписок в месяц. Годовые приводим к месяцу, пробные, отменённые
 * и поставленные на паузу не считаем — иначе отчёт завышал бы расходы.
 */
export function subscriptionMonthlyTotal(subscriptions: Subscription[]): number {
  return subscriptions.filter(isBillable).reduce((sum, item) => sum + monthlyCost(item), 0);
}

// ─── Доходы ──────────────────────────────────────────────────────────────────

export function incomesOfMonth(incomes: Income[], month: Date): Income[] {
  return incomes.filter((income) => isSameMonth(income.receivedAt, month));
}

export function sumIncomes(incomes: Income[]): number {
  return incomes.reduce((sum, income) => sum + income.amount, 0);
}

export type IncomeSlice = {
  key: string;
  name: string;
  icon: string;
  amount: number;
  share: number;
};

/** Разбивка доходов месяца по источникам. */
export function incomeBreakdown(monthIncomes: Income[]): IncomeSlice[] {
  const buckets = new Map<string, { name: string; icon: string; amount: number }>();

  for (const income of monthIncomes) {
    const key = income.categoryKey || income.categoryName;
    const bucket = buckets.get(key) ?? {
      name: income.categoryName,
      icon: income.categoryIcon,
      amount: 0,
    };
    bucket.amount += income.amount;
    buckets.set(key, bucket);
  }

  const total = [...buckets.values()].reduce((sum, bucket) => sum + bucket.amount, 0);

  return [...buckets.entries()]
    .map(([key, bucket]) => ({
      key,
      name: bucket.name,
      icon: bucket.icon,
      amount: bucket.amount,
      share: total > 0 ? bucket.amount / total : 0,
    }))
    .sort((left, right) => right.amount - left.amount);
}

export type IncomeExpenseSummary = {
  income: number;
  /** Расходы месяца вместе с подписками: они такой же отток денег. */
  expenses: number;
  /** income − expenses; отрицательное значение — перерасход. */
  difference: number;
  isDeficit: boolean;
};

export function incomeExpenseSummary(
  monthIncomes: Income[],
  monthExpenses: Expense[],
  subscriptions: Subscription[],
): IncomeExpenseSummary {
  const income = sumIncomes(monthIncomes);
  const expenses = sumExpenses(monthExpenses) + subscriptionMonthlyTotal(subscriptions);

  return {
    income,
    expenses,
    difference: income - expenses,
    isDeficit: income - expenses < 0,
  };
}

// ─── 1. Расходы по категориям ────────────────────────────────────────────────

export type CategorySlice = {
  key: string;
  name: string;
  icon: string;
  amount: number;
  /** Доля от общей суммы месяца, 0..1. */
  share: number;
};

/**
 * Разбивка месяца по категориям.
 *
 * Подписки добавляются отдельным слайсом: в требованиях они названы наравне
 * с едой и транспортом, и это тот же отток денег, только регулярный.
 */
export function categoryBreakdown(
  monthExpenses: Expense[],
  subscriptions: Subscription[],
): CategorySlice[] {
  const buckets = new Map<string, { name: string; icon: string; amount: number }>();

  for (const expense of monthExpenses) {
    const key = expense.categoryId || expense.categoryName;
    const bucket = buckets.get(key) ?? {
      name: expense.categoryName,
      icon: expense.categoryIcon,
      amount: 0,
    };
    bucket.amount += expense.amount;
    buckets.set(key, bucket);
  }

  const subscriptionsTotal = subscriptionMonthlyTotal(subscriptions);
  if (subscriptionsTotal > 0) {
    buckets.set(SUBSCRIPTIONS_SLICE, { name: 'Подписки', icon: '🔁', amount: subscriptionsTotal });
  }

  const total = [...buckets.values()].reduce((sum, bucket) => sum + bucket.amount, 0);

  return [...buckets.entries()]
    .map(([key, bucket]) => ({
      key,
      name: bucket.name,
      icon: bucket.icon,
      amount: bucket.amount,
      share: total > 0 ? bucket.amount / total : 0,
    }))
    .sort((left, right) => right.amount - left.amount);
}

// ─── 2. Динамика по месяцам ──────────────────────────────────────────────────

export type MonthPoint = {
  monthStart: Date;
  label: string;
  amount: number;
  isSelected: boolean;
};

/** Последние `months` месяцев, заканчивая выбранным. */
export function monthlySeries(
  expenses: Expense[],
  months: number,
  selectedMonth: Date,
): MonthPoint[] {
  const points: MonthPoint[] = [];

  for (let step = months - 1; step >= 0; step -= 1) {
    const monthStart = shiftMonth(selectedMonth, -step);
    points.push({
      monthStart,
      label: MONTHS_SHORT[monthStart.getMonth()],
      amount: sumExpenses(expensesOfMonth(expenses, monthStart)),
      isSelected: step === 0,
    });
  }

  return points;
}

// ─── 4. Прогноз до конца месяца ──────────────────────────────────────────────

export type UpcomingCharge = {
  id: string;
  name: string;
  amount: number;
  date: Date;
};

/**
 * Списания подписок в интервале.
 *
 * Считаем фактическую цену списания, а не приведённую к месяцу: годовая
 * подписка списывается целиком, и прогноз обязан это показать.
 */
export function upcomingCharges(
  subscriptions: Subscription[],
  from: Date,
  to: Date,
): { total: number; items: UpcomingCharge[] } {
  const items = subscriptions
    .filter(isBillable)
    .filter(
      (item) =>
        item.nextPaymentAt.getTime() > from.getTime() &&
        item.nextPaymentAt.getTime() <= to.getTime(),
    )
    .map((item) => ({
      id: item.id,
      name: item.name,
      amount: item.price,
      date: item.nextPaymentAt,
    }))
    .sort((left, right) => left.date.getTime() - right.date.getTime());

  return { total: items.reduce((sum, item) => sum + item.amount, 0), items };
}

export type Forecast = {
  /** Уже потрачено за месяц. */
  spent: number;
  /** Сколько ещё спишут подписки до конца месяца. */
  upcomingCharges: number;
  /** Прогноз на конец месяца. */
  projected: number;
  /** Средний расход в день по текущему темпу. */
  dailyRate: number;
  daysLeft: number;
  income: number | null;
  /** Насколько прогноз превышает доход; null — превышения нет или доход не задан. */
  overBy: number | null;
};

export function buildForecast(
  monthExpenses: Expense[],
  subscriptions: Subscription[],
  income: number | null,
  selectedMonth: Date,
  now: Date,
): Forecast {
  const spent = sumExpenses(monthExpenses);
  const monthEnd = endOfMonth(selectedMonth);
  const upcoming = upcomingCharges(subscriptions, now, monthEnd);

  // Темп считаем только для текущего месяца: в прошедшем траты уже состоялись.
  const isCurrentMonth = isSameMonth(selectedMonth, now);
  const daysInMonth = monthEnd.getDate();
  const daysPassed = isCurrentMonth ? now.getDate() : daysInMonth;
  const daysLeft = isCurrentMonth ? daysInMonth - daysPassed : 0;
  const dailyRate = daysPassed > 0 ? spent / daysPassed : 0;
  const projected = spent + dailyRate * daysLeft + upcoming.total;

  return {
    spent,
    upcomingCharges: upcoming.total,
    projected,
    dailyRate,
    daysLeft,
    income,
    overBy: income !== null && projected > income ? projected - income : null,
  };
}

// ─── 5. Календарь списаний ───────────────────────────────────────────────────

export type CalendarPayment = {
  id: string;
  day: number;
  name: string;
  amount: number;
  /** true — дата рассчитана по периоду, а не взята из ближайшего списания. */
  isProjected: boolean;
};

/**
 * День списания через N месяцев от опорной даты.
 *
 * День всегда берём из опорной даты, а не из уже сдвинутой: иначе подписка
 * со списанием 31-го числа после февраля навсегда съехала бы на 28-е.
 * В коротких месяцах день подрезается по их длине.
 */
function paymentDayInMonth(anchor: Date, monthOffset: number): Date {
  const base = new Date(anchor.getFullYear(), anchor.getMonth() + monthOffset, 1);
  const lastDay = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  base.setDate(Math.min(anchor.getDate(), lastDay));
  return base;
}

/**
 * Списания подписок, попадающие в месяц.
 *
 * В базе хранится только ближайшее списание (`nextPaymentAt`), поэтому
 * остальные даты — и будущие, и прошедшие — считаются из периода подписки.
 * Назад ограничиваем датой создания: раньше подписки ещё не существовало.
 */
export function paymentsForMonth(
  subscriptions: Subscription[],
  month: Date,
): CalendarPayment[] {
  const monthIndex = month.getFullYear() * 12 + month.getMonth();
  const payments: CalendarPayment[] = [];

  for (const subscription of subscriptions) {
    if (!isBillable(subscription)) continue;

    const anchor = subscription.nextPaymentAt;
    const anchorIndex = anchor.getFullYear() * 12 + anchor.getMonth();
    const step = subscription.period === 'year' ? 12 : 1;
    const diff = monthIndex - anchorIndex;

    // Годовая подписка попадает только в каждый двенадцатый месяц.
    if (diff % step !== 0) continue;

    const date = paymentDayInMonth(anchor, diff);
    if (subscription.createdAt && date.getTime() < subscription.createdAt.getTime()) {
      continue;
    }

    payments.push({
      // Ключ включает сдвиг: у одной подписки в месяце ровно одно списание,
      // но в списке за разные месяцы id должны различаться.
      id: `${subscription.id}-${diff}`,
      day: date.getDate(),
      name: subscription.name,
      amount: subscription.price,
      isProjected: diff !== 0,
    });
  }

  return payments.sort((left, right) => left.day - right.day);
}

/** Сумма списаний месяца — подпись под календарём. */
export function paymentsTotal(payments: CalendarPayment[]): number {
  return payments.reduce((sum, payment) => sum + payment.amount, 0);
}

// ─── 8. Сравнение месяцев ────────────────────────────────────────────────────

export type MonthComparison = {
  current: number;
  previous: number;
  /** null — в прошлом месяце нечего сравнивать. */
  changePercent: number | null;
  currentMonth: string;
  previousMonth: string;
};

export function compareMonths(expenses: Expense[], selectedMonth: Date): MonthComparison {
  const current = sumExpenses(expensesOfMonth(expenses, selectedMonth));
  const previousMonth = shiftMonth(selectedMonth, -1);
  const previous = sumExpenses(expensesOfMonth(expenses, previousMonth));

  return {
    current,
    previous,
    changePercent: previous > 0 ? ((current - previous) / previous) * 100 : null,
    currentMonth: MONTHS_PREPOSITIONAL[selectedMonth.getMonth()],
    previousMonth: MONTHS_PREPOSITIONAL[previousMonth.getMonth()],
  };
}

// ─── 9. Средний чек по категории ─────────────────────────────────────────────

export type AverageCheck = {
  key: string;
  name: string;
  icon: string;
  average: number;
  count: number;
  total: number;
};

/**
 * Средняя трата по категории.
 *
 * Категории с одной тратой пропускаем: её «среднее» — это и есть сама трата,
 * такая строка только засоряет отчёт.
 */
export function averageChecks(monthExpenses: Expense[], minCount = 2): AverageCheck[] {
  const buckets = new Map<string, { name: string; icon: string; total: number; count: number }>();

  for (const expense of monthExpenses) {
    const key = expense.categoryId || expense.categoryName;
    const bucket = buckets.get(key) ?? {
      name: expense.categoryName,
      icon: expense.categoryIcon,
      total: 0,
      count: 0,
    };
    bucket.total += expense.amount;
    bucket.count += 1;
    buckets.set(key, bucket);
  }

  return [...buckets.entries()]
    .filter(([, bucket]) => bucket.count >= minCount)
    .map(([key, bucket]) => ({
      key,
      name: bucket.name,
      icon: bucket.icon,
      average: bucket.total / bucket.count,
      count: bucket.count,
      total: bucket.total,
    }))
    .sort((left, right) => right.average - left.average);
}

// ─── 10. Экспорт ─────────────────────────────────────────────────────────────

/** Экранируем разделитель и кавычки, иначе таблица «поедет» в редакторе. */
function csvField(value: string): string {
  if (value.includes(';') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** Числа для CSV — с запятой: так их понимает Excel с русской локалью. */
function csvMoney(value: number): string {
  return value.toFixed(2).replace('.', ',');
}

/**
 * CSV за месяц. Разделитель — точка с запятой: Excel в русской локали ждёт
 * именно его, а запятая занята десятичным разделителем.
 */
export function buildMonthCsv(
  monthExpenses: Expense[],
  selectedMonth: Date,
  currency: string,
  subscriptionsMonthly: number,
): string {
  const lines: string[] = [];

  lines.push(`Отчёт за ${monthTitle(selectedMonth)}`);
  lines.push('');
  lines.push(['Дата', 'Категория', 'Комментарий', `Сумма, ${currency}`].join(';'));

  const sorted = [...monthExpenses].sort(
    (left, right) => left.spentAt.getTime() - right.spentAt.getTime(),
  );

  for (const expense of sorted) {
    lines.push(
      [
        csvField(isoDate(expense.spentAt)),
        csvField(expense.categoryName),
        csvField(expense.comment),
        csvMoney(expense.amount),
      ].join(';'),
    );
  }

  const total = sumExpenses(monthExpenses);
  lines.push('');
  lines.push(['Итого расходов', '', '', csvMoney(total)].join(';'));
  lines.push(['Подписки в месяц', '', '', csvMoney(subscriptionsMonthly)].join(';'));
  lines.push(['Всего с подписками', '', '', csvMoney(total + subscriptionsMonthly)].join(';'));

  return lines.join('\n');
}
