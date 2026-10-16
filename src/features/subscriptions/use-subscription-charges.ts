import { useEffect, useRef, useState } from 'react';

import {
  chargeDocumentId,
  createSubscriptionCharge,
  subscribeToExpenses,
} from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';

import { planCharges } from './charges';
import { subscribeToSubscriptions } from './repository';
import type { Subscription } from './types';

/**
 * Дописывает в журнал расходов те списания подписок, которых там ещё нет.
 *
 * Запускается один раз на всё приложение — из `(app)/_layout`, поэтому работает
 * с любого экрана. Записи идемпотентны: id документа — «подписка плюс дата»,
 * так что повторный проход ничего не создаёт и второй записи о том же платеже
 * не появится.
 */
export function useSubscriptionCharges(uid: string | null): void {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const isSyncing = useRef(false);

  useEffect(() => {
    if (!uid) return;

    const unsubscribers = [
      subscribeToSubscriptions(uid, setSubscriptions),
      subscribeToExpenses(uid, setExpenses),
    ];

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [uid]);

  useEffect(() => {
    if (!uid || isSyncing.current) return;

    const planned = planCharges(
      subscriptions,
      new Set(expenses.map((item) => item.id)),
      new Date(),
      chargeDocumentId,
    );
    if (planned.length === 0) return;

    isSyncing.current = true;
    void Promise.all(planned.map((charge) => createSubscriptionCharge(uid, charge)))
      .catch(() => {
        // Нет сети — запись останется в очереди Firestore, а следующий проход
        // доберёт то, чего не хватает.
      })
      .finally(() => {
        isSyncing.current = false;
      });
  }, [uid, subscriptions, expenses]);
}
