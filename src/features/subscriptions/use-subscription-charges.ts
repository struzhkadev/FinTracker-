import { useEffect, useRef, useState } from 'react';

import { createSubscriptionCharge } from '@/features/expenses/repository';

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

  useEffect(() => {
    if (!uid) return;

    return subscribeToSubscriptions(uid, setSubscriptions);
  }, [uid]);

  useEffect(() => {
    if (!uid || isSyncing.current) return;

    const now = new Date();
    const due = subscriptions
      .map((subscription) => ({ subscription, plan: duePlan(subscription, now) }))
      .filter((entry) => entry.plan.dates.length > 0);
    if (due.length === 0) return;

    isSyncing.current = true;
    void (async () => {
      for (const { subscription, plan } of due) {
        for (const chargedAt of plan.dates) {
          await createSubscriptionCharge(uid, {
            subscriptionId: subscription.id,
            subscriptionName: subscription.name,
            amount: subscription.price,
            chargedAt,
          });
        }

        await updateSubscription(uid, subscription.id, {
          nextPaymentAt: plan.nextPaymentAt,
          endsAt: plan.endsAt,
          ...(plan.clearsTrial ? { isTrial: false } : {}),
        });
      }
    })()
      .catch(() => {
        // Нет сети — запись останется в очереди Firestore, а следующий проход
        // доберёт то, чего не хватает.
      })
      .finally(() => {
        isSyncing.current = false;
      });
  }, [uid, subscriptions]);
}
