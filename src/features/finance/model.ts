/**
 * Модель финансовых данных.
 *
 * Всё лежит в подколлекциях пользователя:
 *   users/{uid}/categories/{id}
 *   users/{uid}/goals/{id}
 *   users/{uid}/subscriptions/{id}
 *
 * Подколлекции выбраны осознанно: правила безопасности описываются один раз
 * на ветку `users/{uid}` и не требуют фильтра по владельцу в каждом запросе.
 */

export type Category = {
  id: string;
  name: string;
  icon: string;
  isCustom: boolean;
};

export type Goal = {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  /** Дата в формате YYYY-MM-DD. */
  deadline: string;
  currency: string;
};

export type SubscriptionPeriod = 'weekly' | 'monthly' | 'yearly';

export type Subscription = {
  id: string;
  title: string;
  amount: number;
  currency: string;
  period: SubscriptionPeriod;
  /** Дата в формате YYYY-MM-DD. */
  nextPaymentDate: string;
};

export const SUBSCRIPTION_PERIODS: { value: SubscriptionPeriod; label: string; days: number }[] = [
  { value: 'weekly', label: 'Раз в неделю', days: 7 },
  { value: 'monthly', label: 'Раз в месяц', days: 30 },
  { value: 'yearly', label: 'Раз в год', days: 365 },
];

export function periodLabel(period: SubscriptionPeriod): string {
  return SUBSCRIPTION_PERIODS.find((item) => item.value === period)?.label ?? 'Раз в месяц';
}

export function periodDays(period: SubscriptionPeriod): number {
  return SUBSCRIPTION_PERIODS.find((item) => item.value === period)?.days ?? 30;
}

/** Стандартный набор категорий, который предлагается в онбординге. */
export const DEFAULT_CATEGORIES: { name: string; icon: string }[] = [
  { name: 'Еда', icon: '🍽' },
  { name: 'Транспорт', icon: '🚌' },
  { name: 'Развлечения', icon: '🎬' },
  { name: 'Жильё', icon: '🏠' },
  { name: 'Здоровье', icon: '💊' },
  { name: 'Связь', icon: '📱' },
  { name: 'Одежда', icon: '👕' },
  { name: 'Прочее', icon: '📦' },
];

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
];

/** Date → «2026-11-11». */
export function toIsoDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** «2026-11-11» → «11 ноября 2026». Без Intl: одинаково на всех платформах. */
export function formatIsoDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  return `${day} ${MONTHS_GENITIVE[month - 1]} ${year}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

/** Сколько дней осталось до даты (может быть отрицательным). */
export function daysUntil(iso: string, from: Date = new Date()): number {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return 0;
  const target = new Date(year, month - 1, day);
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  return Math.round((target.getTime() - start.getTime()) / 86_400_000);
}

/** «через 5 дней», «сегодня», «просрочено» — для карточек платежей. */
export function humanizeDeadline(iso: string): string {
  const days = daysUntil(iso);
  if (days < 0) return 'дата прошла';
  if (days === 0) return 'сегодня';
  if (days === 1) return 'завтра';
  if (days < 5) return `через ${days} дня`;
  return `через ${days} дней`;
}
