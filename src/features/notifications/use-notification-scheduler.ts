import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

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
import {
  getOrSetPendingFirstSeen,
  isNotificationSent,
  prunePendingSeen,
  syncNotifications,
} from './service';

const DEBOUNCE_MS = 2000;

export function useNotificationScheduler(
  uid: string | null,
  enabled: boolean,
  startingBalance: number | null,
  currency: string,
): void {
  const { language } = useTranslation();
  const scopeKey = uid && enabled ? uid : null;
  const [expenses, setExpenses] = useState<{ key: string | null; items: Expense[] }>({
    key: null,
    items: [],
  });
  const [incomes, setIncomes] = useState<{ key: string | null; items: Income[] }>({
    key: null,
    items: [],
  });
  const [subscriptions, setSubscriptions] = useState<{ key: string | null; items: Subscription[] }>({
    key: null,
    items: [],
  });
  const [categories, setCategories] = useState<{ key: string | null; items: Category[] }>({
    key: null,
    items: [],
  });
  const [goals, setGoals] = useState<{ key: string | null; items: Goal[] }>({
    key: null,
    items: [],
  });

  useEffect(() => {
    if (!uid || !enabled) return;

    const activeKey = uid;
    const unsubscribes = [
      subscribeToExpenses(uid, (items) => setExpenses({ key: activeKey, items })),
      subscribeToIncomes(uid, (items) => setIncomes({ key: activeKey, items })),
      subscribeToSubscriptions(uid, (items) => setSubscriptions({ key: activeKey, items })),
      subscribeToCategories(uid, (items) => setCategories({ key: activeKey, items })),
      subscribeToGoals(uid, (items) => setGoals({ key: activeKey, items })),
    ];

    return () => {
      for (const unsubscribe of unsubscribes) unsubscribe();
    };
  }, [uid, enabled]);

  const [foregroundTick, setForegroundTick] = useState(0);

  useEffect(() => {
    if (!enabled) return;

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setForegroundTick((value) => value + 1);
    });

    return () => subscription.remove();
  }, [enabled]);

  useEffect(() => {
    if (!uid || !enabled || !scopeKey) return;
    if (
      expenses.key !== scopeKey ||
      incomes.key !== scopeKey ||
      subscriptions.key !== scopeKey ||
      categories.key !== scopeKey ||
      goals.key !== scopeKey
    ) {
      return;
    }

    const timer = setTimeout(() => {
      const now = new Date();
      const activePendingIds = new Set([
        ...expenses.items.filter((item) => item.pending).map((item) => item.id),
        ...incomes.items.filter((item) => item.pending).map((item) => item.id),
      ]);
      prunePendingSeen(uid, activePendingIds);

      const planned = planNotifications({
        expenses: expenses.items,
        incomes: incomes.items,
        subscriptions: subscriptions.items,
        categories: categories.items,
        goals: goals.items,
        startingBalance,
        currency,
        language,
        now,
        isSent: (marker) => isNotificationSent(uid, marker),
        pendingFirstSeen: (id) => getOrSetPendingFirstSeen(uid, id, now),
      });

      void syncNotifications(uid, planned);
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [
    uid,
    enabled,
    scopeKey,
    foregroundTick,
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
