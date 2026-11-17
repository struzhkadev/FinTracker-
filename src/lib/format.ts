/**
 * Форматирование сумм, денег и дат.
 *
 * Функции принимают язык последним необязательным аргументом: вызовы без него
 * работают как раньше и дают русский вариант, а переведённые экраны передают
 * язык из `useTranslation()`. Так локализация внедряется по экранам и не
 * ломает те, что ещё не переведены.
 *
 * Без `Intl`: он есть не во всех сборках Hermes, а правила для двух языков
 * короткие и предсказуемые.
 */
import {
  formatDayAndMonth as formatDayAndMonthByLanguage,
  formatFullDate as formatFullDateByLanguage,
} from '@/i18n/dates';
import { formatPlural } from '@/i18n/plurals';
import type { Language } from '@/i18n/types';
import { translate } from '@/i18n';

/**
 * Приводит ввод к числу с точкой, разбираясь с разделителями разрядов.
 *
 * «1 234,5», «1234.5», «1,234.5» → «1234.5», «1,234» → «1234» (три знака после
 * разделителя — это разряды, а не копейки), «1,23» → «1.23». Иначе в
 * английской локали «1,234» превращалось в 1.234 — ошибка в тысячу раз.
 */
function normalizeAmountBody(body: string): string {
  const commaIndex = body.lastIndexOf(',');
  const dotIndex = body.lastIndexOf('.');
  const hasBoth = commaIndex !== -1 && dotIndex !== -1;

  if (hasBoth) {
    const decimalIndex = Math.max(commaIndex, dotIndex);
    return `${body.slice(0, decimalIndex).replace(/[.,]/g, '')}.${body
      .slice(decimalIndex + 1)
      .replace(/[.,]/g, '')}`;
  }

  const onlyIndex = commaIndex !== -1 ? commaIndex : dotIndex;
  if (onlyIndex === -1) return body;

  const separator = commaIndex !== -1 ? ',' : '.';
  const parts = body.split(separator);
  // Один разделитель и не три знака после него — это десятичная часть.
  if (parts.length === 2 && parts[1].length !== 3) {
    return `${parts[0]}.${parts[1]}`;
  }

  // Иначе все разделители считаем разрядными («1,234», «1.234.567»).
  return parts.join('');
}

/**
 * Чистит ввод суммы по мере набора: только цифры и один десятичный разделитель.
 *
 * Возвращает строку в том же виде, в каком её набрал человек (точку или запятую
 * не меняем), но выкидывает буквы, лишние разделители и знаки. Это страховка
 * поверх `keyboardType`: на Android с физической клавиатурой в поле можно
 * вставить любой текст.
 */
export function sanitizeAmountInput(
  input: string,
  options: { allowNegative?: boolean; maxDecimals?: number } = {},
): string {
  const { allowNegative = false, maxDecimals = 2 } = options;
  const negative = allowNegative && input.trimStart().startsWith('-');
  // Единый вид: первая запятая/точка — десятичная, остальные отбрасываем.
  const digitsAndSeparators = input.replace(/[^\d.,]/g, '');
  const decimalIndex = digitsAndSeparators.search(/[.,]/);
  const integerPart =
    decimalIndex === -1
      ? digitsAndSeparators
      : digitsAndSeparators.slice(0, decimalIndex).replace(/[.,]/g, '');
  const fractionPart =
    decimalIndex === -1
      ? ''
      : digitsAndSeparators.slice(decimalIndex + 1).replace(/[.,]/g, '').slice(0, maxDecimals);
  const separator = decimalIndex === -1 ? '' : digitsAndSeparators[decimalIndex];

  const body = decimalIndex === -1 ? integerPart : `${integerPart}${separator}${fractionPart}`;
  return `${negative ? '-' : ''}${body}`;
}

/**
 * Чистит целое число: только цифры (лимиты, количество дней).
 */
export function sanitizeIntegerInput(input: string, maxLength = 9): string {
  return input.replace(/\D/g, '').slice(0, maxLength);
}

/** 1234.5 → «1 234,50» (ru) / «1,234.50» (en) — сумма без валюты. */
export function formatAmount(value: number, language: Language = 'ru'): string {
  // NaN/Infinity приходят из повреждённых документов и из деления на ноль:
  // без этой проверки на экран попадало «NaN,undefined».
  if (!Number.isFinite(value)) return '—';

  const [integer, fraction] = Math.abs(value).toFixed(2).split('.');
  const groupSeparator = language === 'en' ? ',' : ' ';
  const decimalSeparator = language === 'en' ? '.' : ',';
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, groupSeparator);
  return `${grouped}${decimalSeparator}${fraction}`;
}

/** 1234.5 → «1 234,50 BYN» / «1,234.50 BYN» */
export function formatMoney(value: number, currency: string, language: Language = 'ru'): string {
  const sign = value < 0 ? '−' : '';
  return `${sign}${formatAmount(value, language)} ${currency}`;
}

/**
 * 1234.5 → «1 234,50», −5 → «−5,00».
 *
 * Для сумм, которые бывают отрицательными, но где «плюс» писать не нужно —
 * например «Осталось» в карточке баланса. `formatAmount` намеренно беззнаковый,
 * поэтому отрицательное значение без этой функции теряло минус.
 */
export function formatSignedAmount(value: number, language: Language = 'ru'): string {
  return `${value < 0 ? '−' : ''}${formatAmount(value, language)}`;
}

/** Округляет сумму до копеек: в базе не должно быть 12.345. */
export function toCents(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * 1234.5 → «+1 234,50», −8.5 → «−8,50».
 *
 * Для ленты операций: валюта там одна и указана в шапке, а знак показывает
 * направление — приход это или трата.
 */
export function formatSignedMoney(value: number, language: Language = 'ru'): string {
  return `${value < 0 ? '−' : '+'}${formatAmount(value, language)}`;
}

/**
 * Разбирает введённую сумму: «1 234,5», «1234.5» и «1,234.5» → 1234.5.
 *
 * Разделитель разрядов зависит от языка ввода, поэтому последнюю запятую или
 * точку считаем десятичной, а все предыдущие — разрядными. Возвращает null,
 * если строка пустая, не число или не положительная: «0» и случайный текст
 * не должны попадать в базу как запись.
 *
 * После нормализации в строке обязаны остаться только цифры и одна точка:
 * иначе «0x10» и «1e5» молча превращались бы в числа.
 */
export function parseMoney(input: string): number | null {
  const cleaned = input.replace(/\s/g, '');
  if (!cleaned) return null;

  const normalized = normalizeAmountBody(cleaned);

  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;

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
  const cleaned = input.replace(/\s/g, '').replace('−', '-');
  if (!cleaned) return null;

  const negative = cleaned.startsWith('-');
  const body = negative ? cleaned.slice(1) : cleaned;
  if (!body) return null;

  // Разделитель зависит от языка: «1 234,50» и «1,234.50» должны читаться
  // одинаково. Три знака после разделителя — это разряды, а не копейки.
  const normalized = normalizeAmountBody(body);

  // Только число: «12abc» и «0x10» не должны стать остатком.
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;

  const value = Number(normalized) * (negative ? -1 : 1);
  return Number.isFinite(value) ? value : null;
}

/** 25 апреля / 25 April — хватает для ближайших платежей. */
export function formatDayAndMonth(date: Date, language: Language = 'ru'): string {
  return formatDayAndMonthByLanguage(date, language);
}

/**
 * «Сегодня», «Вчера» или «25 апреля» / «Today», «Yesterday» или «25 April».
 *
 * Для ленты операций: свежие записи читаются как «что было недавно», а не как
 * бухгалтерский регистр. Дату оставляем только для более старых дней.
 */
export function formatRelativeDay(
  date: Date,
  language: Language = 'ru',
  today: Date = new Date(),
): string {
  const isSameDay = (left: Date, right: Date): boolean =>
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate();

  if (isSameDay(date, today)) return translate(language, 'date.today');

  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (isSameDay(date, yesterday)) return translate(language, 'date.yesterday');

  return formatDayAndMonth(date, language);
}

/** 25 апреля 2026 / 25 April 2026 — когда без года дата уже непонятна. */
export function formatFullDate(date: Date, language: Language = 'ru'): string {
  return formatFullDateByLanguage(date, language);
}

/** «1 день», «3 дня», «12 дней» / «1 day», «12 days» — вместе с числом. */
export function formatDays(count: number, language: Language = 'ru'): string {
  return formatPlural('days', count, language);
}
