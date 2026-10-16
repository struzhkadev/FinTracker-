import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { StatTile } from '@/components/stat-tile';
import { signOut } from '@/features/auth/google-sign-in';
import { liveBalance, toOperations } from '@/features/balance/logic';
import { buildMonthSummary } from '@/features/money/logic';
import { subscribeToExpenses } from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';
import { subscribeToCategories, subscribeToGoals } from '@/features/finance/collections';
import { daysUntil, formatIsoDate, type Category, type Goal } from '@/features/finance/model';
import { subscribeToIncomes } from '@/features/incomes/repository';
import type { Income } from '@/features/incomes/types';
import { OnboardingFlow } from '@/features/onboarding/onboarding-flow';
import { cardLabels, sortSubscriptions } from '@/features/subscriptions/logic';
import { subscribeToSubscriptions } from '@/features/subscriptions/repository';
import type { Subscription } from '@/features/subscriptions/types';
import {
  ensureUserDocument,
  subscribeToUserProfile,
  type UserProfile,
} from '@/features/user/user-document';
import { formatAmount, formatDayAndMonth, formatMoney, formatSignedMoney } from '@/lib/format';
import { useAuthStore } from '@/store/auth-store';
import { radius, spacing, useTheme } from '@/theme';

type SyncState = 'loading' | 'synced' | 'offline';

/**
 * Главный экран после авторизации.
 *
 * Показывает то, что пользователь ввёл в онбординге: доход, баланс, категории,
 * цель с прогрессом и ближайшие списания. Баланс и «доступно в этом месяце»
 * считаются по реальным операциям — см. src/features/balance/logic.ts.
 */
export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const uid = user?.uid ?? null;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [hasLoadedProfile, setHasLoadedProfile] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>('loading');
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);

  useEffect(() => {
    if (!user) return;
    const currentUser = user;

    // Подписку на профиль запускаем сразу: Firestore отдаёт локальный кэш
    // мгновенно, поэтому главная не должна ждать сервер. Раньше здесь сначала
    // ждали ensureUserDocument, и при недоступной сети экран висел на загрузке.
    const unsubscribe = subscribeToUserProfile(currentUser.uid, (snapshot) => {
      setProfile(snapshot.profile);
      setHasLoadedProfile(true);
      setSyncState(snapshot.profile ? (snapshot.fromCache ? 'offline' : 'synced') : 'loading');
    });

    // Документ создаём параллельно и показ не блокируем: на первом входе без
    // сети данные всё равно возьмём из Firebase Auth.
    void ensureUserDocument(currentUser).catch(() => {
      // Нет сети на первом входе — это не повод не показывать экран.
    });

    return unsubscribe;
  }, [user]);

  useEffect(() => {
    if (!uid) return;

    // Всё это живёт, пока открыт экран. Firestore отдаёт данные из локального
    // кэша, поэтому офлайн они тоже появятся — и онбординг допишет их сам.
    const unsubscribers = [
      // В коллекции лежат и категории расходов, и источники дохода: в плитке
      // «Категории расходов» нужны только первые.
      subscribeToCategories(uid, (items) =>
        setCategories(items.filter((item) => item.kind === 'expense')),
      ),
      subscribeToGoals(uid, setGoals),
      subscribeToSubscriptions(uid, setSubscriptions),
      subscribeToExpenses(uid, setExpenses),
      subscribeToIncomes(uid, setIncomes),
    ];

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [uid]);

  const displayName = profile?.displayName ?? user?.displayName ?? 'Пользователь';
  const email = profile?.email ?? user?.email ?? '—';
  const photoURL = profile?.photoURL ?? user?.photoURL ?? null;
  const currency = profile?.currency ?? 'BYN';
  const firstName = displayName.trim().split(/\s+/)[0] || 'друг';
  const initials = displayName.trim().charAt(0).toUpperCase() || '?';

  // «Сегодня» фиксируем на момент открытия экрана: границы месяца и подписи
  // «Осталось 12 дней» не должны пересчитываться на каждом рендере.
  const [now] = useState(() => new Date());

  const monthlyIncome = profile?.monthlyIncome ?? null;

  // Единый расчёт месяца — тот же модуль, что на Балансе и в аналитике, поэтому
  // «осталось» на всех трёх экранах совпадает.
  const summary = useMemo(
    () =>
      buildMonthSummary({
        incomes,
        expenses,
        subscriptions,
        plannedIncome: monthlyIncome,
        month: now,
      }),
    [incomes, expenses, subscriptions, monthlyIncome, now],
  );

  // Текущий остаток считаем, а не берём из профиля: там лежит только начальная
  // сумма из онбординга, и её никто не пересчитывает при добавлении трат.
  const currentBalance = useMemo(
    () => liveBalance(profile?.currentBalance ?? null, expenses, incomes),
    [profile, expenses, incomes],
  );

  // Последние операции для дашборда — те же записи, что в ленте Баланса.
  const recentOperations = useMemo(() => toOperations(expenses, incomes).slice(0, 3), [expenses, incomes]);

  const goal = goals[0] ?? null;

  // Ближайшие платежи: сортируем по дате списания и убираем отменённые и
  // приостановленные — по ним платить уже нечего. Показываем первые три.
  const upcomingPayments = useMemo(
    () =>
      sortSubscriptions(
        subscriptions.filter((item) => !item.isCancelled && !item.isPaused),
        'paymentDate',
      ).slice(0, 3),
    [subscriptions],
  );

  const syncLabel =
    syncState === 'loading'
      ? 'Читаем профиль…'
      : syncState === 'synced'
        ? 'Профиль синхронизирован с Firestore'
        : 'Офлайн-режим: показан локальный кэш';
  const syncColor =
    syncState === 'synced'
      ? theme.success
      : syncState === 'offline'
        ? theme.primary
        : theme.textMuted;

  // Пока не пришёл ни один снимок профиля, показывать нечего: иначе на секунду
  // мелькнёт дашборд, а поверх него появится онбординг.
  if (!hasLoadedProfile) {
    return (
      <Screen contentStyle={styles.loading}>
        <ActivityIndicator color={theme.primary} />
      </Screen>
    );
  }

  const needsOnboarding = !profile?.onboardingCompleted;

  return (
    <View style={styles.root}>
      {/* Нижняя навигация живёт в (app)/_layout, поэтому снизу отступ не нужен. */}
      <Screen contentStyle={styles.screen} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={[styles.greeting, { color: theme.text }]} numberOfLines={1}>
                Привет, {firstName}
              </Text>
              <Text style={[styles.email, { color: theme.textMuted }]} numberOfLines={1}>
                {email}
              </Text>
            </View>

            {photoURL ? (
              <Image source={{ uri: photoURL }} style={styles.avatar} />
            ) : (
              <View
                style={[styles.avatar, styles.avatarFallback, { backgroundColor: theme.primary }]}>
                <Text style={[styles.avatarText, { color: theme.onPrimary }]}>{initials}</Text>
              </View>
            )}
          </View>

          <View style={[styles.hero, { backgroundColor: theme.primary }]}>
            <Text style={styles.heroLabel}>Осталось в этом месяце</Text>
            <Text style={styles.heroValue}>{formatMoney(summary.left, currency)}</Text>

            {/* Расшифровка: из чего сложилась цифра выше. */}
            {summary.subscriptions > 0 ? (
              <Text style={styles.heroMetaLabel}>
                Траты {formatAmount(summary.spent)} · подписки {formatAmount(summary.subscriptions)}
              </Text>
            ) : null}

            <View style={styles.heroMeta}>
              <View style={styles.heroMetaItem}>
                <Text style={styles.heroMetaLabel}>Доход в месяц</Text>
                <Text style={styles.heroMetaValue}>
                  {monthlyIncome === null ? 'не указан' : formatMoney(monthlyIncome, currency)}
                </Text>
              </View>
              <View style={styles.heroMetaItem}>
                <Text style={styles.heroMetaLabel}>Текущий баланс</Text>
                <Text style={styles.heroMetaValue}>
                  {formatMoney(currentBalance, currency)}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.tiles}>
            <StatTile value={String(subscriptions.length)} label="Подписки" hint="активных" />
            <StatTile value={String(goals.length)} label="Цели" hint="в работе" />
            <StatTile value={String(categories.length)} label="Категории" hint="расходов" />
          </View>

          <Section title="Ближайшие платежи">
            {upcomingPayments.length > 0 ? (
              <View style={styles.list}>
                {upcomingPayments.map((subscription) => {
                  const labels = cardLabels(subscription, now);

                  return (
                    <View
                      key={subscription.id}
                      style={[
                        styles.row,
                        { backgroundColor: theme.surface, borderColor: theme.border },
                      ]}>
                      <View style={styles.rowText}>
                        <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>
                          {subscription.name}
                        </Text>
                        <Text style={[styles.rowMeta, { color: theme.textMuted }]}>
                          {labels.secondary
                            ? `${labels.primary} · ${labels.secondary}`
                            : labels.primary}
                        </Text>
                      </View>
                      <Text style={[styles.rowAmount, { color: theme.text }]}>
                        {formatMoney(subscription.isTrial ? 0 : subscription.price, currency)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : (
              <EmptyState
                title="Списаний пока нет"
                description="Здесь появятся ваши подписки и даты ближайших списаний."
              />
            )}
          </Section>

          <Section title="Цели">
            {goal ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Открыть цели и пополнить накопления"
                onPress={() => router.push('/goals')}
                style={[styles.goal, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={styles.goalHeader}>
                  <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>
                    {goal.title}
                  </Text>
                  <Text style={[styles.rowMeta, { color: theme.textMuted }]}>
                    {goal.deadline ? formatIsoDate(goal.deadline) : 'без срока'}
                  </Text>
                </View>

                <ProgressBar
                  value={goal.targetAmount > 0 ? goal.savedAmount / goal.targetAmount : 0}
                />

                <Text style={[styles.rowMeta, { color: theme.textMuted }]}>
                  {formatMoney(goal.savedAmount, goal.currency)} из{' '}
                  {formatMoney(goal.targetAmount, goal.currency)}
                  {goal.deadline && daysUntil(goal.deadline) > 0
                    ? ` · осталось ${daysUntil(goal.deadline)} дн.`
                    : ''}
                </Text>
              </Pressable>
            ) : (
              <View style={styles.goalEmpty}>
                <EmptyState
                  title="Целей пока нет"
                  description="Поставьте цель — на главном экране появится прогресс накоплений."
                />
                <Button
                  label="Добавить цель"
                  variant="outline"
                  onPress={() => router.push('/goals')}
                />
              </View>
            )}
          </Section>

          {/* Последние операции: короткая лента и переход на Баланс. Заглушек
              на дашборде нет — если записей не было, блок не показывается. */}
          {recentOperations.length > 0 ? (
            <Section title="Последние операции">
              <View style={styles.list}>
                {recentOperations.map((operation) => (
                  <Pressable
                    key={operation.key}
                    accessibilityRole="button"
                    accessibilityLabel="Открыть все операции"
                    onPress={() => router.push('/balance')}
                    style={[
                      styles.row,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}>
                    <Text style={styles.rowIcon}>{operation.icon}</Text>

                    <View style={styles.rowText}>
                      <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>
                        {operation.title}
                      </Text>
                      <Text style={[styles.rowMeta, { color: theme.textMuted }]}>
                        {formatDayAndMonth(operation.date)}
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.rowAmount,
                        { color: operation.kind === 'income' ? theme.success : theme.text },
                      ]}>
                      {formatSignedMoney(
                        operation.kind === 'income' ? operation.amount : -operation.amount,
                      )}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Section>
          ) : null}

          <View style={styles.footer}>
            <View style={styles.syncRow}>
              <View style={[styles.syncDot, { backgroundColor: syncColor }]} />
              <Text style={[styles.syncText, { color: theme.textMuted }]}>{syncLabel}</Text>
            </View>

            <Button
              label="Выйти"
              variant="outline"
              loading={isSigningOut}
              onPress={async () => {
                setIsSigningOut(true);
                try {
                  await signOut();
                } finally {
                  setIsSigningOut(false);
                }
              }}
            />
          </View>
        </ScrollView>
      </Screen>

      {/* Онбординг показывается поверх дашборда, пока в профиле не отмечено,
          что пользователь его прошёл. */}
      {needsOnboarding && uid ? <OnboardingFlow uid={uid} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  screen: {
    paddingHorizontal: 0,
  },
  loading: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '700',
  },
  email: {
    fontSize: 13,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
  },
  hero: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  // На цветной подложке используем белый в обеих темах — контраст всегда достаточный.
  heroLabel: {
    color: 'rgba(255, 255, 255, 0.82)',
    fontSize: 14,
  },
  heroValue: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
  },
  heroMeta: {
    flexDirection: 'row',
    marginTop: spacing.md,
    gap: spacing.lg,
  },
  heroMetaItem: {
    flex: 1,
    gap: 2,
  },
  heroMetaLabel: {
    color: 'rgba(255, 255, 255, 0.82)',
    fontSize: 12,
  },
  rowIcon: {
    fontSize: 20,
    marginRight: 4,
  },
  heroMetaValue: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  tiles: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  rowMeta: {
    fontSize: 13,
  },
  rowAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  goal: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  goalEmpty: {
    gap: spacing.md,
  },
  goalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  footer: {
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  syncDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  syncText: {
    flex: 1,
    fontSize: 13,
  },
});
