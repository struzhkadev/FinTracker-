import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { subscribeToExpenses } from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';
import { subscribeToCategories, subscribeToGoals } from '@/features/finance/collections';
import type { Category, Goal } from '@/features/finance/model';
import type { Income } from '@/features/incomes/types';
import { subscribeToIncomes } from '@/features/incomes/repository';
import { NotificationCard } from '@/features/notifications/components/notification-card';
import { planNotifications } from '@/features/notifications/plan';
import {
  DEFAULT_NOTIFICATION_TOPICS,
  filterByTopics,
  type NotificationTopics,
} from '@/features/notifications/topics';
import { subscribeToSubscriptions } from '@/features/subscriptions/repository';
import type { Subscription } from '@/features/subscriptions/types';
import { subscribeToUserProfile } from '@/features/user/user-document';
import { useTranslation } from '@/i18n';
import { goBackOrHome } from '@/lib/navigation';
import { useAuthStore } from '@/store/auth-store';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

/**
 * Экран «Уведомления» по макету: список того, о чём приложение напомнит.
 *
 * Истории отправленных уведомлений в приложении нет — напоминания планируются
 * на устройстве и живут в системе. Поэтому список собирается тем же модулем,
 * что и расписание (`planNotifications`): человек видит ровно то, что ему
 * пришлют, и ничего выдуманного. Порядок — как в расписании: сначала самое
 * важное.
 */
export default function NotificationsScreen() {
  const router = useRouter();
  const { t, language } = useTranslation();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [currency, setCurrency] = useState('BYN');
  const [startingBalance, setStartingBalance] = useState<number | null>(null);
  /** Разделы, которые человек выбрал в профиле: чужие напоминания не показываем. */
  const [topics, setTopics] = useState<NotificationTopics>(DEFAULT_NOTIFICATION_TOPICS);

  useEffect(() => {
    if (!uid) return;

    const unsubscribers = [
      subscribeToExpenses(uid, setExpenses),
      subscribeToIncomes(uid, setIncomes),
      subscribeToSubscriptions(uid, setSubscriptions),
      subscribeToCategories(uid, setCategories),
      subscribeToGoals(uid, setGoals),
      subscribeToUserProfile(uid, (snapshot) => {
        setCurrency(snapshot.profile?.currency ?? 'BYN');
        setStartingBalance(snapshot.profile?.currentBalance ?? null);
        setTopics(snapshot.profile?.notificationTopics ?? DEFAULT_NOTIFICATION_TOPICS);
      }),
    ];

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [uid]);

  // «Сейчас» фиксируем на момент открытия: план считается от текущей даты.
  const [now] = useState(() => new Date());

  const planned = useMemo(
    () =>
      filterByTopics(
        planNotifications({
          expenses,
          incomes,
          subscriptions,
          categories,
          goals,
          startingBalance,
          currency,
          language,
          now,
        }),
        topics,
      ),
    [
      expenses,
      incomes,
      subscriptions,
      categories,
      goals,
      startingBalance,
      currency,
      language,
      now,
      topics,
    ],
  );

  return (
    <SafeAreaView style={styles.flex} edges={['top']}>
      <View style={styles.header}>
        <BackButton onPress={() => goBackOrHome(router)} label={t('common.backA11y')} />
        <Text style={styles.title} numberOfLines={2}>
          {t('notifications.title')}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {planned.length > 0 ? (
          planned.map((item) => (
            <NotificationCard
              key={item.marker}
              target={item.target}
              title={item.title}
              body={item.body}
            />
          ))
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/subscriptions')}
            style={({ pressed }) => [styles.empty, pressed && styles.pressed]}>
            <Text style={styles.emptyTitle}>{t('notifications.emptyTitle')}</Text>
            <Text style={styles.emptyText}>{t('notifications.emptyText')}</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 16,
  },
  title: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 30,
    letterSpacing: -0.5,
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 16,
    gap: 10,
  },
  empty: {
    paddingVertical: 24,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: design.surface,
    gap: 6,
  },
  pressed: {
    opacity: 0.75,
  },
  emptyTitle: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 15.5,
  },
  emptyText: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 17,
  },
});
