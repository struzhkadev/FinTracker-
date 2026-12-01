// Avoids Intl because some Hermes builds lack full Intl support.
import {
  formatDayAndMonth as formatDayAndMonthByLanguage,
  formatFullDate as formatFullDateByLanguage,
} from '@/i18n/dates';
import { formatPlural } from '@/i18n/plurals';
import type { Language } from '@/i18n/types';
import { translate } from '@/i18n';
import { isSameDay } from '@/lib/date';

function normalizeAmountBody(body: string): string {
  const normalizedInput = body.startsWith('.') || body.startsWith(',') ? `0${body}` : body;
  const commaIndex = normalizedInput.lastIndexOf(',');
  const dotIndex = normalizedInput.lastIndexOf('.');
  const hasBoth = commaIndex !== -1 && dotIndex !== -1;

  if (hasBoth) {
    const decimalIndex = Math.max(commaIndex, dotIndex);
    const intPart = normalizedInput.slice(0, decimalIndex).replace(/[.,]/g, '');
    const fracPart = normalizedInput.slice(decimalIndex + 1);
    if (fracPart.includes(',') || fracPart.includes('.')) return '';
    return `${intPart}.${fracPart}`;
  }

  const onlyIndex = commaIndex !== -1 ? commaIndex : dotIndex;
  if (onlyIndex === -1) return normalizedInput;

  const separator = commaIndex !== -1 ? ',' : '.';
  const parts = normalizedInput.split(separator);
  if (parts.length === 2) {
    return `${parts[0]}.${parts[1]}`;
  }

  if (parts.slice(1).every((part) => part.length === 3)) {
    return parts.join('');
  }

  return '';
}

export function sanitizeAmountInput(
  input: string,
  options: { allowNegative?: boolean; maxDecimals?: number } = {},
): string {
  const { allowNegative = false, maxDecimals = 2 } = options;
  const normalizedSign = input.replace(/−/g, '-');
  const negative = allowNegative && normalizedSign.trimStart().startsWith('-');
  let digitsAndSeparators = normalizedSign.replace(/[^\d.,]/g, '');

  if (maxDecimals <= 0) {
    const integerOnly = digitsAndSeparators.replace(/[.,]/g, '');
    return `${negative ? '-' : ''}${integerOnly}`;
  }

  if (digitsAndSeparators.includes(',') && digitsAndSeparators.includes('.')) {
    const lastSep = Math.max(digitsAndSeparators.lastIndexOf(','), digitsAndSeparators.lastIndexOf('.'));
    digitsAndSeparators =
      digitsAndSeparators.slice(0, lastSep).replace(/[.,]/g, '') + digitsAndSeparators.slice(lastSep);
  }

  const decimalIndex = digitsAndSeparators.search(/[.,]/);
  const integerPart =
    decimalIndex === -1 ? digitsAndSeparators : digitsAndSeparators.slice(0, decimalIndex);
  const fractionPart =
    decimalIndex === -1
      ? ''
      : digitsAndSeparators.slice(decimalIndex + 1).replace(/[.,]/g, '').slice(0, maxDecimals);
  const separator = decimalIndex === -1 ? '' : digitsAndSeparators[decimalIndex];

  const body = decimalIndex === -1 ? integerPart : `${integerPart}${separator}${fractionPart}`;
  return `${negative ? '-' : ''}${body}`;
}

export function sanitizeIntegerInput(input: string, maxLength = 9): string {
  return input.replace(/\D/g, '').slice(0, maxLength);
}

export function toCents(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatAmount(value: number, language: Language = 'ru'): string {
  if (!Number.isFinite(value)) return '—';

  const normalized = Math.abs(value) < 0.005 ? 0 : Math.abs(value);
  const [integer, fraction] = normalized.toFixed(2).split('.');
  const groupSeparator = language === 'en' ? ',' : ' ';
  const decimalSeparator = language === 'en' ? '.' : ',';
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, groupSeparator);
  return `${grouped}${decimalSeparator}${fraction}`;
}

export function formatEditableAmount(value: number, language: Language = 'ru'): string {
  if (!Number.isFinite(value)) return '';
  const normalized = Math.abs(value) < 0.005 ? 0 : Math.abs(value);
  const decimalSeparator = language === 'en' ? '.' : ',';
  return normalized.toFixed(2).replace('.', decimalSeparator);
}

export function formatEditableSignedAmount(value: number, language: Language = 'ru'): string {
  if (!Number.isFinite(value)) return '';
  const normalized = Math.abs(value) < 0.005 ? 0 : value;
  const sign = normalized < 0 ? '-' : '';
  return `${sign}${formatEditableAmount(normalized, language)}`;
}

export function formatMoney(value: number, currency: string, language: Language = 'ru'): string {
  if (!Number.isFinite(value)) return `— ${currency}`;
  const normalized = Math.abs(value) < 0.005 ? 0 : value;
  const sign = normalized < 0 ? '−' : '';
  return `${sign}${formatAmount(normalized, language)} ${currency}`;
}

export function formatSignedAmount(value: number, language: Language = 'ru'): string {
  if (!Number.isFinite(value)) return '—';
  const normalized = Math.abs(value) < 0.005 ? 0 : value;
  return `${normalized < 0 ? '−' : ''}${formatAmount(normalized, language)}`;
}

export function formatSignedMoney(value: number, language: Language = 'ru'): string {
  if (!Number.isFinite(value)) return '—';
  const normalized = Math.abs(value) < 0.005 ? 0 : value;
  const sign = normalized < 0 ? '−' : normalized > 0 ? '+' : '';
  return `${sign}${formatAmount(normalized, language)}`;
}

export function parseMoney(input: string): number | null {
  const cleaned = input.replace(/\s/g, '');
  if (!cleaned) return null;

  const normalized = normalizeAmountBody(cleaned);

  // Strict digit/dot regex prevents Number() from accepting hex ('0x10') or scientific notation ('1e5').
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;

  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value;
}

export function parseAmount(input: string): number | null {
  const cleaned = input.replace(/\s/g, '').replace(/−/g, '-');
  if (!cleaned) return null;

  const negative = cleaned.startsWith('-');
  const body = negative ? cleaned.slice(1) : cleaned;
  if (!body) return null;

  const normalized = normalizeAmountBody(body);

  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;

  const raw = Number(normalized) * (negative ? -1 : 1);
  if (!Number.isFinite(raw)) return null;
  return Object.is(raw, -0) ? 0 : raw;
}

export function formatDayAndMonth(date: Date, language: Language = 'ru'): string {
  return formatDayAndMonthByLanguage(date, language);
}

export function formatRelativeDay(
  date: Date,
  language: Language = 'ru',
  today: Date = new Date(),
): string {
  if (Number.isNaN(date.getTime())) return '';

  if (isSameDay(date, today)) return translate(language, 'date.today');

  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (isSameDay(date, yesterday)) return translate(language, 'date.yesterday');

  if (date.getFullYear() !== today.getFullYear()) {
    return formatFullDate(date, language);
  }

  return formatDayAndMonth(date, language);
}

export function formatFullDate(date: Date, language: Language = 'ru'): string {
  return formatFullDateByLanguage(date, language);
}

export function formatDays(count: number, language: Language = 'ru'): string {
  return formatPlural('days', count, language);
}
