import { daysBetween } from '@/features/subscriptions/logic';
import type { Subscription } from '@/features/subscriptions/types';
import type { Expense } from '@/features/expenses/types';
import type { Income } from '@/features/incomes/types';
import { translate } from '@/i18n';
import { formatMonthInSentence, formatMonthTitle, shortMonthLabels } from '@/i18n/dates';
import type { Language } from '@/i18n/types';
import { endOfMonth, isSameMonth, shiftMonth, startOfMonth, toIsoDate } from '@/lib/date';
import { toCents } from '@/lib/format';

export { endOfMonth, isSameMonth, toIsoDate as isoDate, shiftMonth, startOfMonth };

export function expensesOfMonth(expenses: Expense[], month: Date): Expense[] {
  return expenses.filter((expense) => isSameMonth(expense.spentAt, month));
}

export function sumExpenses(expenses: Expense[]): number {
  return expenses.reduce((sum, expense) => sum + expense.amount, 0);
}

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

export type CategorySlice = {
  key: string;
  name: string;
  icon: string;
  amount: number;
  share: number;
};

// Subscription charges are already stored as expenses (source: 'subscription'); do not add them again.
export function categoryBreakdown(monthExpenses: Expense[]): CategorySlice[] {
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

export type MonthPoint = {
  monthStart: Date;
  label: string;
  amount: number;
  isSelected: boolean;
};

export function monthlySeries(
  expenses: Expense[],
  months: number,
  selectedMonth: Date,
  language: Language = 'ru',
): MonthPoint[] {
  const points: MonthPoint[] = [];
  const shortMonths = shortMonthLabels(language);

  for (let step = months - 1; step >= 0; step -= 1) {
    const monthStart = shiftMonth(selectedMonth, -step);
    points.push({
      monthStart,
      label: shortMonths[monthStart.getMonth()] ?? '',
      amount: sumExpenses(expensesOfMonth(expenses, monthStart)),
      isSelected: step === 0,
    });
  }

  return points;
}

export type UpcomingCharge = {
  id: string;
  name: string;
  amount: number;
  date: Date;
};

export function upcomingCharges(
  subscriptions: Subscription[],
  from: Date,
  to: Date,
): { total: number; items: UpcomingCharge[] } {
  const items = subscriptions
    .filter((item) => !item.isCancelled && !item.isPaused && item.price > 0)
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

  return { total: toCents(items.reduce((sum, item) => sum + item.amount, 0)), items };
}

export type Forecast = {
  spent: number;
  upcomingCharges: number;
  projected: number;
  dailyRate: number;
  daysLeft: number;
  income: number | null;
  overBy: number | null;
};

export function buildForecast(
  monthExpenses: Expense[],
  subscriptions: Subscription[],
  income: number | null,
  selectedMonth: Date,
  now: Date,
): Forecast {
  const spent = toCents(sumExpenses(monthExpenses));
  const monthEnd = endOfMonth(selectedMonth);
  const upcoming = upcomingCharges(subscriptions, now, monthEnd);

  const isCurrentMonth = isSameMonth(selectedMonth, now);
  const daysInMonth = monthEnd.getDate();
  const daysPassed = isCurrentMonth ? now.getDate() : daysInMonth;
  const daysLeft = isCurrentMonth ? daysInMonth - daysPassed : 0;

  // Exclude subscription expenses from dailyRate so lump-sum charges do not skew daily extrapolation.
  const planned = monthExpenses
    .filter((item) => item.source === 'subscription')
    .reduce((sum, item) => sum + item.amount, 0);
  const regular = Math.max(0, spent - planned);
  const dailyRate = daysPassed > 0 ? regular / daysPassed : 0;
  const projected = toCents(spent + dailyRate * daysLeft + upcoming.total);
  const diff = income !== null ? toCents(projected - income) : 0;

  return {
    spent,
    upcomingCharges: upcoming.total,
    projected,
    dailyRate,
    daysLeft,
    income,
    overBy: income !== null && diff > 0 ? diff : null,
  };
}

export type CalendarPayment = {
  id: string;
  day: number;
  name: string;
  amount: number;
  isProjected: boolean;
};

function paymentDayInMonth(anchor: Date, monthOffset: number, anchorDay: number): Date {
  const base = new Date(anchor.getFullYear(), anchor.getMonth() + monthOffset, 1);
  const lastDay = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  base.setDate(Math.min(anchorDay, lastDay));
  return base;
}

export function paymentsForMonth(
  subscriptions: Subscription[],
  month: Date,
): CalendarPayment[] {
  const monthIndex = month.getFullYear() * 12 + month.getMonth();
  const payments: CalendarPayment[] = [];

  for (const subscription of subscriptions) {
    if (subscription.isCancelled || subscription.isPaused || subscription.price <= 0) continue;

    const anchor = subscription.nextPaymentAt;
    const anchorIndex = anchor.getFullYear() * 12 + anchor.getMonth();
    const step = subscription.period === 'year' ? 12 : 1;
    const diff = monthIndex - anchorIndex;

    if (diff % step !== 0) continue;

    const anchorDay = subscription.anchorDay || anchor.getDate();
    const date = paymentDayInMonth(anchor, diff, anchorDay);
    if (subscription.createdAt && daysBetween(subscription.createdAt, date) < 0) {
      continue;
    }

    payments.push({
      id: `${subscription.id}-${diff}`,
      day: date.getDate(),
      name: subscription.name,
      amount: subscription.price,
      isProjected: true,
    });
  }

  return payments.sort((left, right) => left.day - right.day);
}

export function paymentsTotal(payments: CalendarPayment[]): number {
  return toCents(payments.reduce((sum, payment) => sum + payment.amount, 0));
}

export type MonthComparison = {
  current: number;
  previous: number;
  changePercent: number | null;
  currentMonth: string;
  previousMonth: string;
};

export function compareMonths(
  expenses: Expense[],
  selectedMonth: Date,
  language: Language = 'ru',
): MonthComparison {
  const current = toCents(sumExpenses(expensesOfMonth(expenses, selectedMonth)));
  const previousDate = shiftMonth(selectedMonth, -1);
  const previous = toCents(sumExpenses(expensesOfMonth(expenses, previousDate)));

  return {
    current,
    previous,
    changePercent: previous > 0.01 ? ((current - previous) / previous) * 100 : null,
    currentMonth: formatMonthInSentence(selectedMonth, language),
    previousMonth: formatMonthInSentence(previousDate, language),
  };
}

export type AverageCheck = {
  key: string;
  name: string;
  icon: string;
  average: number;
  count: number;
  total: number;
};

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

// Match Excel locale delimiters (';' + ',' for ru; ',' + '.' for en) and quote headers containing ','.
function csvDelimiter(language: Language): string {
  return language === 'en' ? ',' : ';';
}

export function csvField(value: string, delimiter: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  if (
    safe.includes(delimiter) ||
    safe.includes('"') ||
    safe.includes('\n') ||
    safe.includes('\r')
  ) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function csvMoney(value: number, language: Language): string {
  return language === 'en' ? value.toFixed(2) : value.toFixed(2).replace('.', ',');
}

export function buildMonthCsv(
  monthExpenses: Expense[],
  selectedMonth: Date,
  currency: string,
  subscriptionsCharged: number,
  subscriptionsUpcoming: number,
  language: Language = 'ru',
  categoryLabel?: (expense: Expense) => string,
): string {
  const lines: string[] = [];
  const delimiter = csvDelimiter(language);
  const cell = (value: string) => csvField(value, delimiter);

  const monthTitle = formatMonthTitle(selectedMonth, language);
  const monthText =
    language === 'ru' && monthTitle ? monthTitle[0].toLowerCase() + monthTitle.slice(1) : monthTitle;

  lines.push(translate(language, 'export.csv.title', { month: monthText }));
  lines.push('');
  lines.push(
    [
      translate(language, 'export.csv.date'),
      translate(language, 'export.csv.category'),
      translate(language, 'export.csv.comment'),
      translate(language, 'export.csv.amount', { currency }),
    ]
      .map(cell)
      .join(delimiter),
  );

  const sorted = [...monthExpenses].sort(
    (left, right) => left.spentAt.getTime() - right.spentAt.getTime(),
  );

  for (const expense of sorted) {
    lines.push(
      [
        cell(toIsoDate(expense.spentAt)),
        cell(categoryLabel ? categoryLabel(expense) : expense.categoryName),
        cell(expense.comment),
        csvMoney(expense.amount, language),
      ].join(delimiter),
    );
  }

  const total = sumExpenses(monthExpenses);
  lines.push('');
  lines.push(
    [cell(translate(language, 'export.csv.totalExpenses')), '', '', csvMoney(total, language)].join(
      delimiter,
    ),
  );
  lines.push(
    [
      cell(translate(language, 'export.csv.subscriptions')),
      '',
      '',
      csvMoney(subscriptionsCharged, language),
    ].join(delimiter),
  );
  lines.push(
    [
      cell(translate(language, 'export.csv.subscriptionsUpcoming')),
      '',
      '',
      csvMoney(subscriptionsUpcoming, language),
    ].join(delimiter),
  );

  return lines.join('\r\n');
}
