/**
 * Форматирование денежных сумм без зависимости от Intl:
 * поведение одинаково на всех платформах и в Hermes.
 */

/** 1234.5 → «1 234,50» — сумма без валюты. */
export function formatAmount(value: number): string {
  // NaN/Infinity приходят из повреждённых документов и из деления на ноль:
  // без этой проверки на экран попадало «NaN,undefined».
  if (!Number.isFinite(value)) return '—';

  const [integer, fraction] = Math.abs(value).toFixed(2).split('.');
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${grouped},${fraction}`;
}

/** 1234.5 → «1 234,50 BYN» */
export function formatMoney(value: number, currency: string): string {
  const sign = value < 0 ? '−' : '';
  return `${sign}${formatAmount(value)} ${currency}`;
}

/**
 * 1234.5 → «1 234,50», −5 → «−5,00».
 *
 * Для сумм, которые бывают отрицательными, но где «плюс» писать не нужно —
 * например «Осталось» в карточке баланса. `formatAmount` намеренно беззнаковый,
 * поэтому отрицательное значение без этой функции теряло минус.
 */
export function formatSignedAmount(value: number): string {
  return `${value < 0 ? '−' : ''}${formatAmount(value)}`;
}

/**
 * 1234.5 → «+1 234,50», −8.5 → «−8,50».
 *
 * Для ленты операций: валюта там одна и указана в шапке, а знак показывает
 * направление — приход это или трата.
 */
export function formatSignedMoney(value: number): string {
  return `${value < 0 ? '−' : '+'}${formatAmount(value)}`;
}

/**
 * Разбирает введённую сумму: «1 234,5» и «1234.5» → 1234.5.
 * Возвращает null, если строка пустая, не число или не положительная, —
 * чтобы «0» и случайный текст не попадали в базу как расход.
 *
 * Разбор строгий: ровно одно число с необязательной дробной частью. Иначе
 * «1,234» молча превращалось в 1.234 (ошибка в 1000 раз), а «1.234,56»,
 * «0x10» и «1e5» — в неожиданные значения.
 */
export function parseMoney(input: string): number | null {
  const normalized = input.replace(/\s/g, '').replace(',', '.');
  if (!normalized || !/^\d+(\.\d+)?$/.test(normalized)) return null;

  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value;
}

/**
 * Разбирает «опорную» сумму: начальный остаток, доход в месяц.
 *
 * Отличается от `parseMoney` двумя вещами: ноль — допустимое значение (человек
 * может начинать с нуля), и отрицательное тоже (овердрафт). А вот пустая строка
 * значит «не указано», то есть null, — это не то же самое, что введённый ноль.
 */
export function parseAmount(input: string): number | null {
  // Типографский минус «−» приходит при вставке из готовой строки суммы.
  const normalized = input.replace(/\s/g, '').replace(',', '.').replace('−', '-');
  if (!normalized || !/^-?\d+(\.\d+)?$/.test(normalized)) return null;

  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

/** Округляет сумму до копеек: в базе не должно быть 12.345. */
export function toCents(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Названия месяцев в родительном падеже — для «25 апреля». */
const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
] as const;

/** 25 апреля (без года) — хватает для ближайших платежей. */
export function formatDayAndMonth(date: Date): string {
  return `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}`;
}

/**
 * «Сегодня», «Вчера» или «25 апреля».
 *
 * Для ленты операций: свежие записи читаются как «что было недавно», а не как
 * бухгалтерский регистр. Дату оставляем только для более старых дней.
 */
export function formatRelativeDay(date: Date, today: Date = new Date()): string {
  const isSameDay = (left: Date, right: Date): boolean =>
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate();

  if (isSameDay(date, today)) return 'Сегодня';

  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (isSameDay(date, yesterday)) return 'Вчера';

  return formatDayAndMonth(date);
}

/** 25 апреля 2026 — когда без года дата уже непонятна (пробный период, график платежей). */
export function formatFullDate(date: Date): string {
  return `${formatDayAndMonth(date)} ${date.getFullYear()}`;
}

/** «1 день», «3 дня», «12 дней» — вместе с числом, чтобы не склеивать строку на месте. */
export function formatDays(count: number): string {
  const absolute = Math.abs(count);
  const lastTwo = absolute % 100;
  const last = absolute % 10;

  if (lastTwo >= 11 && lastTwo <= 14) return `${count} дней`;
  if (last === 1) return `${count} день`;
  if (last >= 2 && last <= 4) return `${count} дня`;
  return `${count} дней`;
}
