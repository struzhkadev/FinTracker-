import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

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
  /** Подписки, по которым запись отбилась: иначе repeat-цикл на каждом снимке. */
  const failed = useRef<Set<string>>(new Set());
  /** Компонент жив: после выхода не трогаем состояние. */
  const isMounted = useRef(true);
  const [syncTick, setSyncTick] = useState(0);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    // Смена пользователя — новый набор подписок, старые ошибки не в счёт.
    failed.current.clear();
  }, [uid]);

  useEffect(() => {
    if (!uid) return;

    return subscribeToSubscriptions(uid, (next) => {
      // Новый снимок — повод попробовать снова: сеть могла вернуться, а правила
      // починиться. Без сброса одна ошибка выключала списания до перезапуска.
      failed.current.clear();
      setSubscriptions(next);
    });
  }, [uid]);

  /**
   * Часы: подписка должна списаться в момент `nextPaymentAt`, даже если экран
   * открыт и данные не меняются. Раз в минуту пересчитываем, плюс сразу при
   * возврате в приложение.
   */
  useEffect(() => {
    if (!uid) return;

    const timer = setInterval(() => {
      if (isMounted.current) setSyncTick((value) => value + 1);
    }, 60_000);

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setSyncTick((value) => value + 1);
    });

    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    if (isSyncing.current) {
      hasPending.current = true;
      return;
    }

    const now = new Date();
    const due = subscriptions
      .filter((subscription) => !failed.current.has(subscription.id))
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
          // Запоминаем подписку: без этого каждый снимок повторял бы тот же
          // отказ — бесконечный цикл записей и одинаковых сообщений.
          failed.current.add(subscription.id);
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
      if (hasPending.current && isMounted.current) {
        hasPending.current = false;
        setSyncTick((value) => value + 1);
      }
    });
  }, [uid, subscriptions, syncTick]);
}
