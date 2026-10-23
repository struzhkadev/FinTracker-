import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ActionDialog } from '@/components/action-dialog';
import { HintCard } from '@/components/hint-card';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { liveBalance, operationTitle, toOperations } from '@/features/balance/logic';
import { buildMonthSummary } from '@/features/money/logic';
import { isSameMonth } from '@/features/analytics/logic';
import { createExpense, subscribeToExpenses } from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';
import { subscribeToCategories, subscribeToGoals } from '@/features/finance/collections';
import { daysUntil, formatIsoDate, type Category, type Goal } from '@/features/finance/model';
import { createIncome, subscribeToIncomes } from '@/features/incomes/repository';
import type { Income } from '@/features/incomes/types';
import { FreeMoneySheet } from '@/features/home/components/free-money-sheet';
import {
  SOON_THRESHOLD_DAYS,
  cardLabels,
  daysBetween,
  sortSubscriptions,
} from '@/features/subscriptions/logic';
import { subscribeToSubscriptions } from '@/features/subscriptions/repository';
import type { Subscription } from '@/features/subscriptions/types';
import {
  ensureUserDocument,
  subscribeToUserProfile,
  type UserProfile,
} from '@/features/user/user-document';
import { presetLabel, useTranslation } from '@/i18n';
import { toUserMessage } from '@/lib/errors';
import { formatAmount, formatDays, formatMoney, formatRelativeDay, formatSignedMoney } from '@/lib/format';
import { useAuthStore } from '@/store/auth-store';
import { reportSyncError } from '@/store/sync-error-store';
import { showToast } from '@/store/toast-store';
import { radius, spacing, useTheme } from '@/theme';

/** Пункт блока «Требует внимания»: текст, иконка и куда ведёт. */
type AttentionItem = {
  key: string;
  icon: string;
  text: string;
  action: string;
  onPress: () => void;
};

/**
 * Главный экран — «что сейчас с деньгами и что требует внимания».
 *
 * Это лента приоритетов, а не копия других вкладок: одна главная цифра, блок
 * внимания, ближайшие списания, последние операции и цель. Все суммы считает
 * общий модуль `@/features/money`, поэтому цифры совпадают с Балансом и
 * аналитикой. Заглушек здесь нет: если показывать нечего, блок скрывается.
 */
export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t, language } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const uid = user?.uid ?? null;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [hasLoadedProfile, setHasLoadedProfile] = useState(false);
  const [isFreeSheetOpen, setIsFreeSheetOpen] = useState(false);
  const [isRecordDialogOpen, setIsRecordDialogOpen] = useState(false);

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
    const unsubscribe = subscribeToUserProfile(
      currentUser.uid,
      (snapshot) => {
        setProfile(snapshot.profile);
        setHasLoadedProfile(true);
      },
      (error: unknown) => {
        // Без ошибки этот экран висел на индикаторе вечно: первый снимок
        // профиля — единственное, что снимает загрузку.
        setHasLoadedProfile(true);
        reportSyncError(toUserMessage(error, t('home.profileFailed')));
      },
    );

    // Документ создаём параллельно и показ не блокируем: на первом входе без
    // сети данные всё равно возьмём из Firebase Auth.
    void ensureUserDocument(currentUser).catch(() => {
      // Нет сети на первом входе — это не повод не показывать экран.
    });

    return unsubscribe;
  }, [user, t]);

  useEffect(() => {
    if (!uid) return;

    // Всё это живёт, пока открыт экран. Firestore отдаёт данные из локального
    // кэша, поэтому офлайн они тоже появятся — и онбординг допишет их сам.
    const unsubscribers = [
      // Категории нужны ради лимитов: они лежат в самих категориях.
      subscribeToCategories(uid, setCategories),
      subscribeToGoals(uid, setGoals),
      subscribeToSubscriptions(uid, setSubscriptions),
      subscribeToExpenses(uid, setExpenses),
      subscribeToIncomes(uid, setIncomes),
    ];

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [uid]);

  const displayName = profile?.displayName ?? user?.displayName ?? t('common.viewer');
  const email = profile?.email ?? user?.email ?? '—';
  const photoURL = profile?.photoURL ?? user?.photoURL ?? null;
  const currency = profile?.currency ?? 'BYN';
  const firstName = displayName.trim().split(/\s+/)[0] || t('home.friendName');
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
  const recentOperations = useMemo(
    () => toOperations(expenses, incomes).slice(0, 3),
    [expenses, incomes],
  );

  /**
   * Последняя операция — для «как в последний раз».
   *
   * Списания подписок пропускаем: их нельзя «повторить» вручную, они приходят
   * из графика подписок и живут со служебной категорией.
   */
  const latestOperation = useMemo(() => {
    const repeatable = toOperations(
      expenses.filter((item) => item.source !== 'subscription'),
      incomes,
    );
    return repeatable[0] ?? null;
  }, [expenses, incomes]);

  // Отложенное в целях — деньги уже распределённые, поэтому из «свободных» их
  // вычитаем. Считаем только цели в валюте профиля: разные валюты не сложить.
  const goalsSaved = useMemo(
    () => goals.reduce((sum, item) => sum + (item.currency === currency ? item.savedAmount : 0), 0),
    [goals, currency],
  );

  // Сколько ещё спишут до конца месяца: это тоже занятые деньги.
  const upcomingThisMonth = useMemo(() => {
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    return subscriptions
      .filter((item) => !item.isCancelled && !item.isPaused)
      // Просроченные тоже считаем: планировщик спишет их при первом удобном
      // случае, а раньше они не попадали ни в списания, ни в «ещё спишут».
      .filter((item) => item.nextPaymentAt <= monthEnd)
      .reduce((sum, item) => sum + (item.isTrial ? 0 : item.price), 0);
  }, [subscriptions, now]);

  // «Свободно» — сколько можно тратить, не трогая отложенное и помня о том,
  // что ещё спишут до конца месяца.
  const freeNow = currentBalance - goalsSaved - upcomingThisMonth;

  // Блок внимания: только то, что требует решения или срока. Пусто — блока нет.
  const attention = useMemo<AttentionItem[]>(() => {
    const items: AttentionItem[] = [];

    // Категория, которая подошла к лимиту: считаем факт месяца по категориям.
    const spentByCategory = new Map<string, number>();
    for (const expense of expenses) {
      if (!isSameMonth(expense.spentAt, now)) continue;
      spentByCategory.set(
        expense.categoryId,
        (spentByCategory.get(expense.categoryId) ?? 0) + expense.amount,
      );
    }

    const overLimit = categories
      .filter((item) => item.kind === 'expense' && item.limit !== null && item.limit > 0)
      .map((item) => ({ item, spent: spentByCategory.get(item.id) ?? 0 }))
      .filter((entry) => entry.spent >= (entry.item.limit ?? 0) * 0.8)
      .sort(
        (left, right) =>
          right.spent / (right.item.limit ?? 1) - left.spent / (left.item.limit ?? 1),
      )[0];

    if (overLimit) {
      const limit = overLimit.item.limit ?? 0;
      const isOver = overLimit.spent > limit;

      items.push({
        key: 'limit',
        icon: isOver ? '🚫' : '📊',
        text:
          t('home.overLimit', {
            name: presetLabel(overLimit.item.presetKey, overLimit.item.name, t),
            spent: formatAmount(overLimit.spent, language),
            limit: formatAmount(limit, language),
          }) + t(isOver ? 'home.overLimitExceeded' : 'home.overLimitAlmost'),
        action: t('tabs.analytics'),
        onPress: () => router.push('/analytics'),
      });
    }

    const soon = subscriptions
      .filter((item) => !item.isCancelled && !item.isPaused && !item.isTrial)
      .map((item) => ({ item, days: daysBetween(now, item.nextPaymentAt) }))
      .filter((entry) => entry.days >= 0 && entry.days <= SOON_THRESHOLD_DAYS)
      .sort((left, right) => left.days - right.days)[0];

    if (soon) {
      const when =
        soon.days === 0
          ? t('date.today')
          : soon.days === 1
            ? t('home.tomorrow')
            : t('home.inDays', { days: formatDays(soon.days, language) });

      items.push({
        key: 'charge',
        icon: '💳',
        text: t('home.chargeSoon', {
          when,
          amount: formatMoney(soon.item.price, currency, language),
          name: soon.item.name,
        }),
        action: t('tabs.subscriptions'),
        onPress: () => router.push('/subscriptions'),
      });
    }

    if (summary.left < 0) {
      items.push({
        key: 'deficit',
        icon: '⚠️',
        text: t('home.deficit', {
          amount: formatMoney(Math.abs(summary.left), currency, language),
        }),
        action: t('tabs.analytics'),
        onPress: () => router.push('/analytics'),
      });
    }

    if (monthlyIncome === null) {
      items.push({
        key: 'plan',
        icon: '🎯',
        text: t('home.noPlan'),
        action: t('home.setPlan'),
        onPress: () => router.push('/balance'),
      });
    }

    const reached = goals.find(
      (item) => item.targetAmount > 0 && item.savedAmount >= item.targetAmount,
    );
    if (reached) {
      items.push({
        key: 'goal',
        icon: '🎉',
        text: t('home.goalReached', { title: reached.title }),
        action: t('common.goals'),
        onPress: () => router.push('/goals'),
      });
    }

    return items.slice(0, 3);
  }, [
    subscriptions,
    goals,
    categories,
    expenses,
    summary.left,
    monthlyIncome,
    currency,
    now,
    router,
    t,
    language,
  ]);

  function askWhatToRecord() {
    setIsRecordDialogOpen(true);
  }

  /**
   * «Как в последний раз»: копия последней операции на сегодня.
   *
   * Люди записывают одно и то же — кофе, проезд, продукты. Повтор в один тап
   * экономит три-четыре нажатия и не требует искать категорию заново.
   */
  function repeatLast() {
    setIsRecordDialogOpen(false);
    if (!uid || !latestOperation) return;

    const amount = latestOperation.amount;

    if (latestOperation.kind === 'expense') {
      const source = expenses.find((item) => item.id === latestOperation.id);
      if (!source) return;

      void createExpense(uid, {
        amount,
        categoryId: source.categoryId,
        categoryName: source.categoryName,
        categoryIcon: source.categoryIcon,
        comment: source.comment,
        spentAt: new Date(),
      }).catch((cause: unknown) => {
        reportSyncError(toUserMessage(cause, t('home.repeatFailedExpense')));
      });
    } else {
      const source = incomes.find((item) => item.id === latestOperation.id);
      if (!source) return;

      void createIncome(uid, {
        amount,
        categoryKey: source.categoryKey,
        categoryName: source.categoryName,
        categoryIcon: source.categoryIcon,
        comment: source.comment,
        receivedAt: new Date(),
      }).catch((cause: unknown) => {
        reportSyncError(toUserMessage(cause, t('home.repeatFailedIncome')));
      });
    }

    showToast(t('home.recorded', { amount: formatAmount(amount, language) }));
  }

  const goal = goals[0] ?? null;

  // Человеческая строка вместо ряда цифр: подробности — в шторке по тапу.
  const freeHint = [
    goalsSaved > 0
      ? t('home.goalsSaved', { amount: formatAmount(goalsSaved, language) })
      : null,
    upcomingThisMonth > 0
      ? t('home.upcomingToEnd', { amount: formatAmount(upcomingThisMonth, language) })
      : null,
  ]
    .filter((part): part is string => part !== null)
    .join(' · ');

  // Ближайшие платежи: сортируем по дате списания и убираем отменённые и
  // приостановленные — по ним платить уже нечего. Показываем первые три.
  const upcomingPayments = useMemo(
    () =>
      sortSubscriptions(
        subscriptions.filter((item) => !item.isCancelled && !item.isPaused),
        'paymentDate',
      ).slice(0, 2),
    [subscriptions],
  );

  // Пока не пришёл ни один снимок профиля, показывать нечего: иначе на секунду
  // мелькнёт дашборд, а поверх него появится онбординг.
  if (!hasLoadedProfile) {
    return (
      <Screen contentStyle={styles.loading}>
        <ActivityIndicator color={theme.primary} />
      </Screen>
    );
  }

  return (
    <View style={styles.root}>
      {/* Нижняя навигация живёт в (app)/_layout, поэтому снизу отступ не нужен. */}
      <Screen contentStyle={styles.screen} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={[styles.greeting, { color: theme.text }]} numberOfLines={1}>
                {t('home.greeting', { name: firstName })}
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

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.hero.a11y')}
            onPress={() => setIsFreeSheetOpen(true)}
            style={({ pressed }) => [
              styles.hero,
              { backgroundColor: theme.primary },
              pressed && styles.heroPressed,
            ]}>
            <Text style={styles.heroLabel}>{t('home.hero.label')}</Text>
            <Text style={styles.heroValue}>{formatMoney(freeNow, currency, language)}</Text>

            {/* Одна человеческая строка вместо двух рядов цифр. */}
            {freeHint ? <Text style={styles.heroMetaLabel}>{freeHint}</Text> : null}

            <Text style={styles.heroMore}>{t('home.hero.more')}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.addRecordA11y')}
            onPress={askWhatToRecord}
            style={({ pressed }) => [
              styles.quickAdd,
              { backgroundColor: theme.primary },
              pressed && styles.quickAddPressed,
            ]}>
            <Text style={[styles.quickAddText, { color: theme.onPrimary }]}>
              {t('home.addRecord')}
            </Text>
          </Pressable>

          {/* Блок появляется только тогда, когда есть на что обратить внимание. */}
          {attention.length > 0 ? (
            <Section title={t('home.attention')}>
              <View style={styles.list}>
                {attention.map((item) => (
                  <Pressable
                    key={item.key}
                    accessibilityRole="button"
                    accessibilityLabel={item.text}
                    onPress={item.onPress}
                    style={[
                      styles.row,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}>
                    <Text style={styles.rowIcon}>{item.icon}</Text>

                    <View style={styles.rowText}>
                      <Text style={[styles.rowTitle, { color: theme.text }]}>{item.text}</Text>
                    </View>

                    <Text style={[styles.rowMeta, { color: theme.primary }]}>{item.action} ›</Text>
                  </Pressable>
                ))}
              </View>
            </Section>
          ) : null}

          {/* Скоро списания: две ближайшие строки и переход в раздел. Если
              подписок нет — подсказка, иначе блок исчезал бы молча. */}
          {upcomingPayments.length === 0 ? (
            <Section title={t('home.upcoming')}>
              <HintCard
                icon="💳"
                text={t('home.upcomingEmpty')}
                actionLabel={t('home.upcomingEmptyAction')}
                onPress={() => router.push('/subscriptions')}
              />
            </Section>
          ) : null}

          {upcomingPayments.length > 0 ? (
            <Section title={t('home.upcoming')}>
              <View style={styles.list}>
                {upcomingPayments.map((subscription) => {
                  const labels = cardLabels(subscription, now, language);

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
                        {formatMoney(
                          subscription.isTrial ? 0 : subscription.price,
                          currency,
                          language,
                        )}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/subscriptions')}
                style={styles.sectionLink}>
                <Text style={[styles.sectionLinkText, { color: theme.primary }]}>
                  {t('home.upcomingAll')}
                </Text>
              </Pressable>
            </Section>
          ) : null}

          <Section title={t('home.goals')}>
            {goal ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('home.goalsOpenA11y')}
                  onPress={() => router.push('/goals')}
                  style={[
                    styles.goal,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}>
                  <View style={styles.goalHeader}>
                    <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>
                      {goal.title}
                    </Text>
                    <Text style={[styles.rowMeta, { color: theme.textMuted }]}>
                      {goal.deadline
                        ? formatIsoDate(goal.deadline, language)
                        : t('home.goalsNoDeadline')}
                    </Text>
                  </View>

                  <ProgressBar
                    value={goal.targetAmount > 0 ? goal.savedAmount / goal.targetAmount : 0}
                  />

                  <Text style={[styles.rowMeta, { color: theme.textMuted }]}>
                    {t('home.goalProgress', {
                      saved: formatMoney(goal.savedAmount, goal.currency, language),
                      target: formatMoney(goal.targetAmount, goal.currency, language),
                    })}
                    {goal.deadline && daysUntil(goal.deadline) > 0
                      ? t('home.goalsLeft', { days: formatDays(daysUntil(goal.deadline), language) })
                      : ''}
                  </Text>
                </Pressable>

                {/* На Главной одна цель, остальные — за этой ссылкой. */}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('home.goalsOpenAllA11y')}
                  onPress={() => router.push('/goals')}
                  style={styles.sectionLink}>
                  <Text style={[styles.sectionLinkText, { color: theme.primary }]}>
                    {goals.length > 1
                      ? t('home.goalsAll', { count: goals.length })
                      : t('home.goalsAllPlain')}
                  </Text>
                </Pressable>
              </>
            ) : (
              <HintCard
                icon="🎯"
                text={t('home.goalsEmptyHint')}
                actionLabel={t('home.goalsEmptyAction')}
                onPress={() => router.push('/goals')}
              />
            )}
          </Section>

          {/* Последние операции: короткая лента и переход на Баланс. Если
              записей нет — подсказка с первым действием вместо пустоты. */}
          {recentOperations.length === 0 ? (
            <Section title={t('home.operations')}>
              <HintCard
                icon="🧾"
                text={t('home.operationsEmpty')}
                actionLabel={t('home.operationsEmptyAction')}
                onPress={askWhatToRecord}
              />
            </Section>
          ) : null}

          {recentOperations.length > 0 ? (
            <Section title={t('home.operations')}>
              <View style={styles.list}>
                {recentOperations.map((operation) => (
                  <Pressable
                    key={operation.key}
                    accessibilityRole="button"
                    accessibilityLabel={t('home.operationsOpenA11y')}
                    onPress={() => router.push('/balance')}
                    style={[
                      styles.row,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}>
                    <Text style={styles.rowIcon}>{operation.icon}</Text>

                    <View style={styles.rowText}>
                      <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>
                        {operationTitle(operation, categories, t)}
                      </Text>
                      <Text style={[styles.rowMeta, { color: theme.textMuted }]}>
                        {formatRelativeDay(operation.date, language)}
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.rowAmount,
                        { color: operation.kind === 'income' ? theme.success : theme.text },
                      ]}>
                      {formatSignedMoney(
                        operation.kind === 'income' ? operation.amount : -operation.amount,
                        language,
                      )}
                      {operation.pending ? ' ⏳' : ''}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/balance')}
                style={styles.sectionLink}>
                <Text style={[styles.sectionLinkText, { color: theme.primary }]}>
                  {t('home.operationsAll')}
                </Text>
              </Pressable>
            </Section>
          ) : null}
        </ScrollView>
      </Screen>

      <FreeMoneySheet
        visible={isFreeSheetOpen}
        currency={currency}
        balance={currentBalance}
        goalsSaved={goalsSaved}
        upcoming={upcomingThisMonth}
        free={freeNow}
        summary={summary}
        onClose={() => setIsFreeSheetOpen(false)}
      />

      <ActionDialog
        visible={isRecordDialogOpen}
        title={t('home.whatToRecord')}
        message={t('home.whatToRecordText')}
        actions={[
          { key: 'expense', label: t('home.expense'), onPress: () => router.push('/add-expense') },
          { key: 'income', label: t('home.income'), onPress: () => router.push('/add-income') },
          // Быстрый повтор: чаще всего записывают то же, что и в прошлый раз.
          ...(latestOperation
            ? [
                {
                  key: 'repeat',
                  label: t('home.repeatLast', {
                    amount: formatAmount(latestOperation.amount, language),
                    title: operationTitle(latestOperation, categories, t),
                  }),
                  onPress: repeatLast,
                },
              ]
            : []),
        ]}
        onClose={() => setIsRecordDialogOpen(false)}
      />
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
  heroMetaLabel: {
    color: 'rgba(255, 255, 255, 0.82)',
    fontSize: 13,
  },
  heroPressed: {
    opacity: 0.92,
  },
  heroMore: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  quickAdd: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  quickAddPressed: {
    opacity: 0.85,
  },
  quickAddText: {
    fontSize: 16,
    fontWeight: '600',
  },
  sectionLink: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  sectionLinkText: {
    fontSize: 14,
    fontWeight: '600',
  },
  rowIcon: {
    fontSize: 20,
    marginRight: 4,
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
  goalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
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
