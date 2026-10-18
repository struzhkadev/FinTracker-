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
import { addMonths } from '@/features/finance/model';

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

export function duePlan(subscription: Subscription, now: Date, maxPeriods = MAX_PERIODS): DuePlan {
  const stepMonths = subscription.period === 'month' ? 1 : 12;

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

    nextPaymentAt = atNoon(addMonths(nextPaymentAt, stepMonths));
    endsAt = nextPaymentAt;
  }

  return { dates, nextPaymentAt, endsAt, clearsTrial };
}

/** Полдень вместо полуночи: при переводе в UTC дата не «уедет» на сутки назад. */
function atNoon(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
}
