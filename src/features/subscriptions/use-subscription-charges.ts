import { useEffect, useRef, useState } from 'react';

import { createSubscriptionCharge } from '@/features/expenses/repository';
import { translateNow } from '@/i18n';
import { toUserMessage } from '@/lib/errors';
import { reportSyncError } from '@/store/sync-error-store';

import { duePlan } from './charges';
import { subscribeToSubscriptions, updateSubscription } from './repository';
import type { Subscription } from './types';

/**
 * Автоматические списания подписок.
 *
 * Подписка списывается сама, как с карты: как только `nextPaymentAt` наступил,
 * в журнал расходов попадает запись за этот период, а даты подписки сдвигаются
 * вперёд. Поэтому прогресс-бар начинается заново, а «каждый месяц» работает без
 * участия пользователя.
 *
 * Порядок важен: сначала запись (id детерминированный, повтор дубль не создаёт),
 * потом сдвиг даты. Если процесс прервётся между ними, следующий проход увидит
 * ту же дату, убедится, что запись уже есть, и просто сдвинет период.
 */
export function useSubscriptionCharges(uid: string | null): void {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const isSyncing = useRef(false);
  /** Снимок пришёл во время прохода: после него нужно пересчитать ещё раз. */
  const hasPending = useRef(false);
  const [syncTick, setSyncTick] = useState(0);

  useEffect(() => {
    if (!uid) return;

    return subscribeToSubscriptions(uid, setSubscriptions);
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    if (isSyncing.current) {
      hasPending.current = true;
      return;
    }

    const now = new Date();
    const due = subscriptions
      .map((subscription) => ({ subscription, plan: duePlan(subscription, now) }))
      .filter((entry) => entry.plan.dates.length > 0);
    if (due.length === 0) return;

    isSyncing.current = true;
    void (async () => {
      for (const { subscription, plan } of due) {
        // Каждая подписка — в своём try: сбой одной не должен блокировать
        // остальные (раньше первое исключение выходило из всего цикла).
        try {
          // Бесплатную подписку (цена 0) не записываем: правило расходов требует
          // amount > 0, запись отбивалась бы, а дата при этом не сдвигалась —
          // и попытка повторялась на каждом снимке. Период всё равно закрываем.
          if (subscription.price > 0) {
            for (const chargedAt of plan.dates) {
              await createSubscriptionCharge(uid, {
                subscriptionId: subscription.id,
                subscriptionName: subscription.name,
                amount: subscription.price,
                chargedAt,
              });
            }
          }

          await updateSubscription(uid, subscription.id, {
            nextPaymentAt: plan.nextPaymentAt,
            endsAt: plan.endsAt,
            ...(plan.clearsTrial ? { isTrial: false } : {}),
          });
        } catch (cause) {
          // Ошибку показываем, а не глотаем: «списания не идут» иначе выглядит
          // как тишина, хотя это отказ правил или сети.
          reportSyncError(
            toUserMessage(
              cause,
              translateNow('subscriptions.chargeFailed', { name: subscription.name }),
            ),
          );
        }
      }
    })().finally(() => {
      isSyncing.current = false;
      if (hasPending.current) {
        hasPending.current = false;
        setSyncTick((value) => value + 1);
      }
    });
  }, [uid, subscriptions, syncTick]);
}
