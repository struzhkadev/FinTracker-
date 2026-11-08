/**
 * Пересобирает напоминания при изменении данных.
 *
 * Локальное уведомление живёт в системе само, но его текст фиксируется в момент
 * планирования. Чтобы «итоги недели» не показывали прошлонедельные суммы, а
 * лимит не срабатывал после удаления траты, расписание пересобирается при каждом
 * изменении денежных данных и при открытии приложения.
 */
import { useEffect, useState } from 'react';

import { subscribeToExpenses } from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';
import { subscribeToCategories, subscribeToGoals } from '@/features/finance/collections';
import type { Category, Goal } from '@/features/finance/model';
import { subscribeToIncomes } from '@/features/incomes/repository';
import type { Income } from '@/features/incomes/types';
import { subscribeToSubscriptions } from '@/features/subscriptions/repository';
import type { Subscription } from '@/features/subscriptions/types';
import { useTranslation } from '@/i18n';

import { planNotifications } from './plan';
import { syncNotifications } from './service';
import { filterByTopics, type NotificationTopics } from './topics';

/** Пауза после последнего изменения: не пересобирать на каждую запись. */
const DEBOUNCE_MS = 2000;

export function useNotificationScheduler(
  uid: string | null,
  enabled: boolean,
  /** Разделы, по которым человек согласился получать напоминания. */
  topics: NotificationTopics,
  /** Начальный остаток из профиля: без него нельзя понять, ушли ли деньги в минус. */
  startingBalance: number | null,
  /** Валюта профиля: цели в других валютах не складываем с остатком. */
  currency: string,
): void {
  const { language } = useTranslation();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);

  useEffect(() => {
    if (!uid || !enabled) return;

    const unsubscribes = [
      subscribeToExpenses(uid, setExpenses),
      subscribeToIncomes(uid, setIncomes),
      subscribeToSubscriptions(uid, setSubscriptions),
      subscribeToCategories(uid, setCategories),
      subscribeToGoals(uid, setGoals),
    ];

    return () => {
      for (const unsubscribe of unsubscribes) unsubscribe();
    };
  }, [uid, enabled]);

  useEffect(() => {
    if (!enabled) return;

    const timer = setTimeout(() => {
      const planned = planNotifications({
        expenses,
        incomes,
        subscriptions,
        categories,
        goals,
        startingBalance,
        currency,
        language,
        now: new Date(),
      });

      void syncNotifications(filterByTopics(planned, topics));
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [
    enabled,
    topics,
    expenses,
    incomes,
    subscriptions,
    categories,
    goals,
    startingBalance,
    currency,
    language,
  ]);
}
