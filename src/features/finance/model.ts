/**
 * Модель финансовых данных онбординга.
 *
 * Всё лежит в подколлекциях пользователя:
 *   users/{uid}/categories/{id}
 *   users/{uid}/goals/{id}
 *
 * Подколлекции выбраны осознанно: правила безопасности описываются один раз
 * на ветку `users/{uid}` и не требуют фильтра по владельцу в каждом запросе.
 *
 * Подписок здесь нет: у них своя, более богатая модель —
 * src/features/subscriptions. Держать вторую копию типа `Subscription`
 * в проекте опасно: два несовместимых набора полей легко перепутать.
 */
import { monthName } from '@/i18n/dates';
import type { Language } from '@/i18n/types';

/**
 * Вид категории: расходная или доходная.
 *
 * Оба списка живут в одной коллекции `users/{uid}/categories` и различаются этим
 * полем — так правила безопасности описываются один раз, а экран настроек
 * показывает оба списка. У записей, созданных онбордингом, поля нет: их считаем
 * расходными, потому что онбординг спрашивает именно про траты.
 */
export type CategoryKind = 'expense' | 'income';

export type Category = {
  id: string;
  name: string;
  icon: string;
  isCustom: boolean;
  /** Ключ перевода для пресета; null — категория создана пользователем. */
  presetKey: string | null;
  kind: CategoryKind;
  /**
   * Лимит трат в месяц; null — лимита нет.
   *
   * Лежит в самом документе категории, а не в отдельной коллекции: правила
   * Firestore проверяют только название и иконку, поэтому новое поле не требует
   * ни новой коллекции, ни деплоя правил.
   */
  limit: number | null;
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

/**
 * Стандартный набор категорий, который предлагается в онбординге.
 *
 * `presetKey` — ключ перевода названия (см. src/i18n). В базе хранится и он,
 * и сам `name`: ключ позволяет показать название на языке пользователя,
 * а `name` остаётся запасным вариантом для старых документов и для случая,
 * когда перевод почему-то отсутствует.
 */
export const DEFAULT_CATEGORIES: {
  name: string;
  icon: string;
  presetKey: 'category.food' | 'category.transport' | 'category.entertainment' | 'category.housing' | 'category.health' | 'category.mobile' | 'category.clothes' | 'category.other';
}[] = [
  { name: 'Еда', icon: '🍽', presetKey: 'category.food' },
  { name: 'Транспорт', icon: '🚌', presetKey: 'category.transport' },
  { name: 'Развлечения', icon: '🎬', presetKey: 'category.entertainment' },
  { name: 'Жильё', icon: '🏠', presetKey: 'category.housing' },
  { name: 'Здоровье', icon: '💊', presetKey: 'category.health' },
  { name: 'Связь', icon: '📱', presetKey: 'category.mobile' },
  { name: 'Одежда', icon: '👕', presetKey: 'category.clothes' },
  { name: 'Прочее', icon: '📦', presetKey: 'category.other' },
];

/** Date → «2026-11-11». */
export function toIsoDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * «2026-11-11» → «11 ноября 2026» / «11 November 2026».
 *
 * Язык — необязательный последний аргумент, как во всех функциях
 * `@/lib/format`: ещё не переведённые экраны продолжают работать по-русски.
 */
export function formatIsoDate(iso: string, language: Language = 'ru'): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  return `${day} ${monthName(language, month - 1, 'withDay')} ${year}`;
}

/**
 * Прибавляет месяцы, не выходя за пределы месяца.
 *
 * Наивный `setMonth` переносит переполнение: 31 января + 1 месяц = 3 марта.
 * Для подписок это неверно — платёж должен оставаться в пределах следующего
 * месяца, то есть 28 (или 29) февраля.
 */
export function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  const day = next.getDate();

  next.setDate(1);
  next.setMonth(next.getMonth() + months);

  // День ограничиваем длиной получившегося месяца.
  const daysInMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, daysInMonth));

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
