/**
 * Планировщик списаний подписок.
 *
 * Подписка ведёт себя как в жизни: деньги списываются с карты автоматически,
 * пока пользователь её не отменит. Поэтому «долг» считается просто — пока
 * `nextPaymentAt` не позже сегодняшнего дня, период закончился: пишем списание
 * на эту дату и сдвигаем подписку на шаг вперёд.
 *
 * Важно: запись создаётся ДО сдвига даты (см. `useSubscriptionCharges`). Если
 * сдвиг уже произошёл, период больше не пересчитывается — поэтому удалённое
 * пользователем списание не появляется заново.
 */
import { daysBetween } from './logic';
import type { Subscription } from './types';

/** Сколько периодов готовы «догнать» за один проход — защита от цикла. */
const MAX_PERIODS = 60;

export type DuePlan = {
  /** Даты, за которые должен появиться расход; по возрастанию. */
  dates: Date[];
  /** Дата следующего списания после сдвига. */
  nextPaymentAt: Date;
  /** Конец текущего оплаченного периода после сдвига. */
  endsAt: Date;
  /** Пробный период закончился — подписка стала платной. */
  clearsTrial: boolean;
};

/**
 * Дата с опорным днём в конкретном месяце.
 *
 * День подрезается по длине месяца: 31-е в феврале становится 28-м (29-м), но
 * только на этот месяц — в марте снова 31-е.
 */
function dateWithAnchor(year: number, month: number, anchorDay: number): Date {
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(anchorDay, lastDay), 12);
}

/**
 * Следующая дата платежа: сдвиг на `months` от `date`, день — опорный.
 *
 * Раньше здесь был `addMonths` от уже подрезанной даты, и подписка «31-го»
 * навсегда превращалась в «28-е»: 31 янв → 28 фев → 28 мар. Теперь день всегда
 * берётся из опорного значения.
 */
function stepFrom(date: Date, months: number, anchorDay: number): Date {
  const base = new Date(date.getFullYear(), date.getMonth() + months, 1);
  return dateWithAnchor(base.getFullYear(), base.getMonth(), anchorDay);
}

export function duePlan(subscription: Subscription, now: Date, maxPeriods = MAX_PERIODS): DuePlan {
  const stepMonths = subscription.period === 'month' ? 1 : 12;
  const anchorDay = subscription.anchorDay;

  let nextPaymentAt = atNoon(subscription.nextPaymentAt);
  let endsAt = atNoon(subscription.endsAt);
  const dates: Date[] = [];
  let clearsTrial = false;

  // Отменённые и приостановленные сами не продлеваются: платить по ним нечего.
  if (subscription.isCancelled || subscription.isPaused) {
    return { dates, nextPaymentAt, endsAt, clearsTrial };
  }

  for (let index = 0; index < maxPeriods; index += 1) {
    if (nextPaymentAt.getTime() > now.getTime()) break;

    dates.push(nextPaymentAt);
    // Первый платёж после пробного периода — уже настоящие деньги.
    if (subscription.isTrial && dates.length === 1) clearsTrial = true;

    nextPaymentAt = stepFrom(nextPaymentAt, stepMonths, anchorDay);
    endsAt = nextPaymentAt;
  }

  return { dates, nextPaymentAt, endsAt, clearsTrial };
}

/**
 * Куда сдвинуть даты после паузы.
 *
 * Пока подписка на паузе, `nextPaymentAt` не меняется. Если возобновить её через
 * несколько месяцев, `duePlan` увидит все прошедшие периоды и выпишет расходы
 * задним числом (до 60 записей). Поэтому при возобновлении переносим даты на
 * ближайший опорный день, который ещё не наступил.
 *
 * `null` — сдвигать нечего: дата и так в будущем.
 */
export function datesAfterResume(
  subscription: Subscription,
  now: Date,
): { nextPaymentAt: Date; endsAt: Date } | null {
  if (subscription.nextPaymentAt.getTime() > now.getTime()) return null;

  const today = atNoon(now);

  // Сравниваем календарные дни, а не моменты: возобновление в день списания
  // не должно зависеть от того, утро сейчас или вечер.
  const isFuture = (date: Date) => daysBetween(now, date) > 0;

  let next: Date;

  if (subscription.period === 'month') {
    // Ближайший опорный день в этом месяце, иначе — в следующем.
    const candidate = dateWithAnchor(today.getFullYear(), today.getMonth(), subscription.anchorDay);
    next = isFuture(candidate)
      ? candidate
      : dateWithAnchor(today.getFullYear(), today.getMonth() + 1, subscription.anchorDay);
  } else {
    // Годовая: тот же месяц, что и прошлое списание. Если он уже прошёл —
    // следующий год, а не «через 12 месяцев от сегодня».
    const month = subscription.nextPaymentAt.getMonth();
    const candidate = dateWithAnchor(today.getFullYear(), month, subscription.anchorDay);
    next = isFuture(candidate)
      ? candidate
      : dateWithAnchor(today.getFullYear() + 1, month, subscription.anchorDay);
  }

  return { nextPaymentAt: next, endsAt: next };
}

/** Полдень вместо полуночи: при переводе в UTC дата не «уедет» на сутки назад. */
function atNoon(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
}
