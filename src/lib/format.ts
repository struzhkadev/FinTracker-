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

/** 1234.5 → «1 234,50» (ru) / «1,234.50» (en) — сумма без валюты. */
export function formatAmount(value: number, language: Language = 'ru'): string {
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
 */
export function parseMoney(input: string): number | null {
  const cleaned = input.replace(/\s/g, '');
  if (!cleaned) return null;

  const decimalIndex = Math.max(cleaned.lastIndexOf(','), cleaned.lastIndexOf('.'));
  const normalized =
    decimalIndex === -1
      ? cleaned
      : `${cleaned.slice(0, decimalIndex).replace(/[.,]/g, '')}.${cleaned
          .slice(decimalIndex + 1)
          .replace(/[.,]/g, '')}`;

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
  if (!normalized) return null;

  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

/** 25 апреля / 25 April — хватает для ближайших платежей. */
export function formatDayAndMonth(date: Date, language: Language = 'ru'): string {
  return formatDayAndMonthByLanguage(date, language);
}

/** 25 апреля 2026 / 25 April 2026 — когда без года дата уже непонятна. */
export function formatFullDate(date: Date, language: Language = 'ru'): string {
  return formatFullDateByLanguage(date, language);
}

/** «1 день», «3 дня», «12 дней» / «1 day», «12 days» — вместе с числом. */
export function formatDays(count: number, language: Language = 'ru'): string {
  return formatPlural('days', count, language);
}
