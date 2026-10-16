/**
 * Планировщик списаний подписок.
 *
 * Подписка — это не отдельная сущность в отчётах, а обычная регулярная трата.
 * Здесь считается, какие списания должны лежать в журнале расходов: от даты,
 * когда подписку завели, до сегодняшнего дня с шагом её периода.
 *
 * Функция чистая: ничего не пишет и не знает про Firestore, поэтому её поведение
 * проверяется отдельно от экрана.
 */
import { addMonths } from '@/features/finance/model';

import type { Subscription } from './types';

export type PlannedCharge = {
  subscriptionId: string;
  subscriptionName: string;
  amount: number;
  chargedAt: Date;
};

/** Сколько списаний готовы спланировать за один проход — защита от цикла. */
const MAX_CHARGES_PER_SUBSCRIPTION = 120;

export function planCharges(
  subscriptions: Subscription[],
  existingIds: ReadonlySet<string>,
  now: Date,
  documentId: (subscriptionId: string, chargedAt: Date) => string,
): PlannedCharge[] {
  const planned: PlannedCharge[] = [];

  for (const subscription of subscriptions) {
    // Пробный период не оплачивается, пауза — тем более. Без даты начала
    // восстановить график нельзя, поэтому такие подписки пропускаем.
    if (subscription.isTrial || subscription.isPaused || !subscription.createdAt) continue;

    const stepMonths = subscription.period === 'month' ? 1 : 12;
    let date = atNoon(subscription.createdAt);

    for (let index = 0; index < MAX_CHARGES_PER_SUBSCRIPTION; index += 1) {
      if (date.getTime() > now.getTime()) break;
      // Отменённая: платим только до конца оплаченного периода.
      if (subscription.isCancelled && date.getTime() > subscription.endsAt.getTime()) break;

      if (!existingIds.has(documentId(subscription.id, date))) {
        planned.push({
          subscriptionId: subscription.id,
          subscriptionName: subscription.name,
          amount: subscription.price,
          chargedAt: date,
        });
      }

      date = atNoon(addMonths(date, stepMonths));
    }
  }

  return planned;
}

/** Полдень вместо полуночи: при переводе в UTC дата не «уедет» на сутки назад. */
function atNoon(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
}
