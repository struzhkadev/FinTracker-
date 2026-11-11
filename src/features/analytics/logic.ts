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
import { translate } from '@/i18n';
import { formatMonthInSentence, formatMonthTitle, shortMonthLabels } from '@/i18n/dates';
import type { Language } from '@/i18n/types';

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
 * Списания подписок приходят сюда обычными расходами: их дописывает планировщик
 * (см. `features/subscriptions/charges.ts`), поэтому отдельный слайс «Подписки»
 * больше не нужен — он бы удвоил сумму.
 */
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

// ─── 2. Динамика по месяцам ──────────────────────────────────────────────────

export type MonthPoint = {
  monthStart: Date;
  label: string;
  amount: number;
  isSelected: boolean;
};

/**
 * Последние `months` месяцев, заканчивая выбранным.
 *
 * Сумма — только фактические расходы месяца. Списания подписок уже лежат в
 * журнале обычными записями (см. expenses/repository.ts), поэтому добавлять сюда
 * ещё и плановую стоимость подписок нельзя: столбик удваивался и не сходился с
 * цифрой «Расходы» на том же экране.
 */
export function monthlySeries(
  expenses: Expense[],
  // Подписки больше не входят в сумму ряда — параметр оставлен для совместимости
  // вызовов (аналитика и «Баланс» передают один и тот же набор данных).
  _subscriptions: Subscription[],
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
    // Пробные подписки тоже попадают в «предстоит»: в конце периода с них
    // начнут списывать деньги, и прогноз обязан это учитывать. Отменённые,
    // приостановленные и бесплатные — нет.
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

  // Разовые крупные траты (в том числе уже списанная подписка) не должны
  // разгонять темп: иначе прогноз удваивал годовую подписку, оплаченную 12-го.
  const planned = monthExpenses
    .filter((item) => item.source === 'subscription')
    .reduce((sum, item) => sum + item.amount, 0);
  const regular = Math.max(0, spent - planned);
  const dailyRate = daysPassed > 0 ? regular / daysPassed : 0;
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

export function compareMonths(
  expenses: Expense[],
  selectedMonth: Date,
  language: Language = 'ru',
): MonthComparison {
  const current = sumExpenses(expensesOfMonth(expenses, selectedMonth));
  const previousDate = shiftMonth(selectedMonth, -1);
  const previous = sumExpenses(expensesOfMonth(expenses, previousDate));

  return {
    current,
    previous,
    // Порог в копейку: при базе ровно 1 копейка процент выходил «+9 999 900%».
    changePercent: previous > 0.01 ? ((current - previous) / previous) * 100 : null,
    // Месяц уже в нужном падеже: по-русски «в октябре», по-английски «in October».
    currentMonth: formatMonthInSentence(selectedMonth, language),
    previousMonth: formatMonthInSentence(previousDate, language),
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

/**
 * Разделитель колонок.
 *
 * Русская локаль Excel ждёт «;» (потому что занята запятой), английская — «,».
 * Поэтому разделитель зависит от языка, как и заголовки.
 */
function csvDelimiter(language: Language): string {
  return language === 'en' ? ',' : ';';
}

/** Экранируем разделитель и кавычки, иначе таблица «поедет» в редакторе. */
function csvField(value: string, delimiter: string): string {
  if (value.includes(delimiter) || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** Числа в локали таблицы: «1234,50» для русской, «1234.50» для английской. */
function csvMoney(value: number, language: Language): string {
  return language === 'en' ? value.toFixed(2) : value.toFixed(2).replace('.', ',');
}

/**
 * CSV за месяц.
 *
 * Формат следует языку интерфейса: заголовки, разделитель колонок и десятичный
 * разделитель. Русская локаль Excel открывает такой файл без мастера импорта,
 * английская — тоже, потому что получает привычные ей «,» и «.».
 */
export function buildMonthCsv(
  monthExpenses: Expense[],
  selectedMonth: Date,
  currency: string,
  /** Фактические списания подписок за месяц (уже входят в «Итого расходов»). */
  subscriptionsCharged: number,
  /** Сколько ещё спишут до конца месяца — справочная строка, в итог не входит. */
  subscriptionsUpcoming: number,
  language: Language = 'ru',
  /** Как назвать категорию в файле: экран передаёт локализованную подпись. */
  categoryLabel?: (expense: Expense) => string,
): string {
  const lines: string[] = [];
  const delimiter = csvDelimiter(language);
  const cell = (value: string) => csvField(value, delimiter);

  // «Отчёт: октябрь 2026» — после двоеточия месяц со строчной; в английском
  // название месяца в заголовке остаётся с заглавной.
  const monthTitle = formatMonthTitle(selectedMonth, language);
  const monthText =
    language === 'ru' && monthTitle ? monthTitle[0].toLowerCase() + monthTitle.slice(1) : monthTitle;

  lines.push(translate(language, 'export.csv.title', { month: monthText }));
  lines.push('');
  // Заголовки тоже экранируем: в английской локали разделитель — запятая, и
  // «Amount, BYN» без кавычек распалось бы на две колонки.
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
        cell(isoDate(expense.spentAt)),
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
  // Отдельная справочная строка: эти деньги ещё не ушли, в «Итого» их нет.
  lines.push(
    [
      cell(translate(language, 'export.csv.subscriptionsUpcoming')),
      '',
      '',
      csvMoney(subscriptionsUpcoming, language),
    ].join(delimiter),
  );

  return lines.join('\n');
}
