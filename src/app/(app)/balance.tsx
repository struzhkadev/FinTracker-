import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { MessageDialog } from '@/components/message-dialog';
import {
  expensesOfMonth,
  incomesOfMonth,
  isSameMonth,
  shiftMonth,
  startOfMonth,
} from '@/features/analytics/logic';
import { BalanceHero } from '@/features/balance/components/balance-hero';
import { DayFeed } from '@/features/balance/components/day-feed';
import { MoneySheet } from '@/features/balance/components/money-sheet';
import {
  filterOperations,
  groupByDay,
  liveBalance,
  operationTitle,
  toOperations,
  type FilterKind,
  type Operation,
} from '@/features/balance/logic';
import { deleteExpense, subscribeToExpenses } from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';
import { subscribeToCategories, subscribeToGoals } from '@/features/finance/collections';
import type { Category, Goal } from '@/features/finance/model';
import { deleteIncome, subscribeToIncomes } from '@/features/incomes/repository';
import type { Income } from '@/features/incomes/types';
import { buildMonthSummary } from '@/features/money/logic';
import { subscribeToSubscriptions } from '@/features/subscriptions/repository';
import { findCatalogService } from '@/features/subscriptions/service-catalog';
import type { Subscription } from '@/features/subscriptions/types';
import { subscribeToUserProfile, updateMoneySettings } from '@/features/user/user-document';
import { useTranslation } from '@/i18n';
import { formatMonthTitle } from '@/i18n/dates';
import { formatMoney } from '@/lib/format';
import { useAuthStore } from '@/store/auth-store';
import { showToast } from '@/store/toast-store';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

import pageGradient from '../../../assets/ui/page-gradient.png';

/** Фильтры ленты — как в макете: четыре чипа, включая отдельный «Подписки». */
const FILTERS: { key: FilterKind; labelKey: 'balance.filter.all' | 'balance.filter.income' | 'balance.filter.expense' | 'balance.filter.subscriptions' }[] = [
  { key: 'all', labelKey: 'balance.filter.all' },
  { key: 'income', labelKey: 'balance.filter.income' },
  { key: 'expense', labelKey: 'balance.filter.expense' },
  { key: 'subscription', labelKey: 'balance.filter.subscriptions' },
];

/**
 * Экран «Баланс» — деньги и операции, свёрстанные по макету дизайнера.
 *
 * Композиция: шапка (заголовок, карточка баланса, месяц, фильтры, поиск)
 * закреплена, а лента операций прокручивается внутри — так карточка с суммой не
 * уезжает вверх, когда пользователь листает записи.
 */
export default function BalanceScreen() {
  const router = useRouter();
  const { t, language } = useTranslation();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [categoriesList, setCategoriesList] = useState<Category[]>([]);
  const [currency, setCurrency] = useState('BYN');
  const [startingBalance, setStartingBalance] = useState<number | null>(null);
  const [monthlyIncome, setMonthlyIncome] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(() => startOfMonth(new Date()));
  const [kind, setKind] = useState<FilterKind>('all');
  /** Поиск по загруженной ленте: без запросов к базе, работает офлайн. */
  const [query, setQuery] = useState('');
  /** Операция, об удалении которой спрашиваем подтверждение. */
  const [pendingDelete, setPendingDelete] = useState<Operation | null>(null);
  const [isEditingBalance, setIsEditingBalance] = useState(false);

  // «Сегодня» фиксируем на момент открытия: граница текущего месяца не должна
  // пересчитываться на каждый рендер.
  const [now] = useState(() => new Date());

  // Окно списка занимает примерно треть экрана, как в макете: страница остаётся
  // компактной, а лента прокручивается внутри своего окна.
  const { height: screenHeight } = useWindowDimensions();
  const listHeight = Math.max(200, Math.min(430, Math.round(screenHeight * 0.34)));

  useEffect(() => {
    if (!uid) return;

    const unsubscribers = [
      subscribeToExpenses(uid, setExpenses),
      subscribeToIncomes(uid, setIncomes),
      // Подписки нужны для итога месяца: это такой же отток денег, как траты.
      subscribeToSubscriptions(uid, setSubscriptions),
      subscribeToGoals(uid, setGoals),
      // Категории нужны только ради ключей пресетов: по ним лента показывает
      // переведённые названия, а не текст, сохранённый при вводе.
      subscribeToCategories(uid, setCategoriesList),
      subscribeToUserProfile(uid, (snapshot) => {
        setCurrency(snapshot.profile?.currency ?? 'BYN');
        setStartingBalance(snapshot.profile?.currentBalance ?? null);
        setMonthlyIncome(snapshot.profile?.monthlyIncome ?? null);
      }),
    ];

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [uid]);

  // Остаток считаем по всем операциям, а не по выбранному месяцу: деньги не
  // обнуляются с наступлением нового месяца.
  const balance = useMemo(
    () => liveBalance(startingBalance, expenses, incomes),
    [startingBalance, expenses, incomes],
  );

  const monthExpenses = useMemo(
    () => expensesOfMonth(expenses, selectedMonth),
    [expenses, selectedMonth],
  );
  const monthIncomes = useMemo(
    () => incomesOfMonth(incomes, selectedMonth),
    [incomes, selectedMonth],
  );

  const operations = useMemo(
    () => toOperations(monthExpenses, monthIncomes),
    [monthExpenses, monthIncomes],
  );

  // Названия операций переводим сразу: лента и поиск должны работать с одной и
  // той же подписью. Свои категории и старые записи без ключа остаются текстом
  // пользователя — его данные не переводим.
  const localizedOperations = useMemo(
    () =>
      operations.map((operation) => ({
        ...operation,
        title: operationTitle(operation, categoriesList, t),
      })),
    [operations, categoriesList, t],
  );

  // Итоги в шапке всегда за месяц целиком: фильтр сужает список, но не цифры —
  // иначе «Осталось» переставало бы означать «осталось за месяц».
  const summary = useMemo(
    () =>
      buildMonthSummary({
        incomes,
        expenses,
        subscriptions,
        plannedIncome: monthlyIncome,
        month: selectedMonth,
      }),
    [incomes, expenses, subscriptions, monthlyIncome, selectedMonth],
  );

  const groups = useMemo(
    () => groupByDay(filterOperations(localizedOperations, kind, null, query)),
    [localizedOperations, kind, query],
  );

  // Иконки сервисов для списаний подписок: в ленте показываем логотип Spotify
  // или ChatGPT, а не эмодзи категории «Подписки».
  const serviceGlyphs = useMemo(() => {
    const map: Record<string, ImageSourcePropType | null> = {};
    for (const subscription of subscriptions) {
      map[subscription.id] = findCatalogService(subscription.serviceKey)?.glyph ?? null;
    }
    return map;
  }, [subscriptions]);

  // В копилку идут только цели в валюте профиля: суммировать разные валюты
  // в одну цифру нельзя.
  const goalsSaved = useMemo(
    () => goals.reduce((sum, goal) => sum + (goal.currency === currency ? goal.savedAmount : 0), 0),
    [goals, currency],
  );

  const isCurrentMonth = isSameMonth(selectedMonth, now);
  const hasAnyOperations = expenses.length > 0 || incomes.length > 0;

  /** Ошибка сохранения — показывается своим диалогом, а не системным окном. */
  const [error, setError] = useState<{ title: string; message: string } | null>(null);

  function reportFailure(cause: unknown, action: string) {
    const message = cause instanceof Error ? cause.message : String(cause);
    setError({ title: t('balance.failed', { action }), message });
  }

  function goToMonth(delta: number) {
    setSelectedMonth((current) => shiftMonth(current, delta));
  }

  /**
   * Удаление операции — с подтверждением в оформлении приложения.
   *
   * Серверного ответа не ждём: офлайн запись уходит в локальную очередь, а
   * строка исчезает сразу.
   */
  function performDelete(operation: Operation) {
    setPendingDelete(null);
    if (!uid) return;

    const removal =
      operation.kind === 'income'
        ? deleteIncome(uid, operation.id)
        : deleteExpense(uid, operation.id);

    void removal.catch((cause: unknown) => reportFailure(cause, t('balance.action.delete')));

    showToast(t(operation.kind === 'income' ? 'balance.deletedIncome' : 'balance.deletedExpense'));
  }

  function handleSaveMoney(value: { startingBalance: number; monthlyIncome: number | null }) {
    if (!uid) return;

    void updateMoneySettings(uid, {
      currentBalance: value.startingBalance,
      monthlyIncome: value.monthlyIncome,
    }).catch((cause: unknown) => reportFailure(cause, t('balance.action.saveAmounts')));
    setIsEditingBalance(false);
  }

  return (
    // stretch, а не cover: картинка узкая и высокая, cover растянул бы её по
    // ширине и показал только верхнюю полоску — фон выглядел однотонным.
    <ImageBackground source={pageGradient} style={styles.safeArea} resizeMode="stretch">
      <SafeAreaView style={styles.flex} edges={['top']}>
      {/* Страница прокручивается целиком: карточка, фильтры, список и кнопки.
          Внутри списка — своя прокрутка, чтобы длинная лента не растягивала
          страницу на несколько экранов. */}
      <ScrollView
        style={styles.page}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled>
        <Text style={styles.pageTitle}>{t('tabs.balance')}</Text>

        <BalanceHero
          balance={balance}
          currency={currency}
          language={language}
          income={summary.income}
          outcome={summary.outcome}
          left={summary.left}
          subscriptionsCharged={summary.subscriptionsCharged}
          monthlyIncome={monthlyIncome}
          goalsSaved={goalsSaved}
          onEdit={() => setIsEditingBalance(true)}
          onOpenGoals={() => router.push('/goals')}
        />

        <View style={styles.monthRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('balance.prevMonth')}
            onPress={() => goToMonth(-1)}
            style={({ pressed }) => [styles.monthCircle, pressed && styles.pressed]}>
            <Text style={styles.monthChevron}>‹</Text>
          </Pressable>

          <Text style={styles.monthLabel}>{formatMonthTitle(selectedMonth, language)}</Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('balance.nextMonth')}
            disabled={isCurrentMonth}
            onPress={() => goToMonth(1)}
            style={({ pressed }) => [
              styles.monthCircle,
              isCurrentMonth && styles.monthCircleDisabled,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.monthChevron}>›</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}>
          {FILTERS.map((filter) => {
            const active = filter.key === kind;

            return (
              <Pressable
                key={filter.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setKind(filter.key)}
                style={({ pressed }) => [
                  styles.chip,
                  active && styles.chipActive,
                  pressed && styles.pressed,
                ]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {t(filter.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.searchBox}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('balance.search')}
            placeholderTextColor={design.muted}
            style={styles.search}
            returnKeyType="search"
          />

          {/* После ввода фильтра его нужно снимать одним нажатием. */}
          {query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('balance.clearSearch')}
              onPress={() => setQuery('')}
              hitSlop={10}
              style={({ pressed }) => [styles.searchClear, pressed && styles.pressed]}>
              <Text style={styles.searchClearGlyph}>×</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Окно со списком: высота по содержимому, но не больше трети экрана. */}
        <View style={styles.listBox}>
          <ScrollView
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
            style={{ maxHeight: listHeight }}
            contentContainerStyle={styles.listContent}>
            {groups.length > 0 ? (
              <DayFeed
                groups={groups}
                language={language}
                serviceGlyphs={serviceGlyphs}
                onDelete={(operation) => setPendingDelete(operation)}
                onPress={(operation) =>
                  router.push(
                    operation.kind === 'income'
                      ? { pathname: '/edit-income', params: { id: operation.id } }
                      : { pathname: '/edit-expense', params: { id: operation.id } },
                  )
                }
              />
            ) : (
              <EmptyState
                title={
                  query.trim()
                    ? t('balance.emptySearchTitle')
                    : hasAnyOperations
                      ? t('balance.emptyMonthTitle')
                      : t('balance.emptyAllTitle')
                }
                description={
                  query.trim()
                    ? t('balance.emptySearchText')
                    : hasAnyOperations
                      ? t('balance.emptyMonthText')
                      : t('balance.emptyAllText')
                }
              />
            )}
          </ScrollView>
        </View>

        {/* Кнопки ввода — внизу страницы, как в макете. */}
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/add-income')}
            style={({ pressed }) => [styles.addPrimary, pressed && styles.pressed]}>
            <Text style={styles.addPrimaryText}>{t('balance.addIncome')}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/add-expense')}
            style={({ pressed }) => [styles.addSecondary, pressed && styles.pressed]}>
            <Text style={styles.addSecondaryText}>{t('balance.addExpense')}</Text>
          </Pressable>
        </View>
      </ScrollView>

      {isEditingBalance ? (
        <MoneySheet
          startingBalance={startingBalance}
          monthlyIncome={monthlyIncome}
          currency={currency}
          onClose={() => setIsEditingBalance(false)}
          onSubmit={handleSaveMoney}
        />
      ) : null}

      <ConfirmDialog
        visible={pendingDelete !== null}
        title={
          pendingDelete?.kind === 'income'
            ? t('balance.deleteIncomeTitle')
            : t('balance.deleteExpenseTitle')
        }
        message={
          pendingDelete
            ? t('balance.deleteText', {
                title: pendingDelete.title,
                amount: formatMoney(pendingDelete.amount, currency, language),
              })
            : ''
        }
        confirmLabel={t('balance.deleteConfirm')}
        cancelLabel={t('balance.deleteKeep')}
        destructive
        onConfirm={() => {
          if (pendingDelete) performDelete(pendingDelete);
        }}
        onCancel={() => setPendingDelete(null)}
      />

      <MessageDialog
        visible={error !== null}
        title={error?.title ?? ''}
        message={error?.message ?? ''}
        onClose={() => setError(null)}
      />
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: design.page,
  },
  page: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 12,
    gap: 12,
  },
  pageTitle: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 30,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
  },
  monthCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E6EFFD',
  },
  monthCircleDisabled: {
    opacity: 0.4,
  },
  monthChevron: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 18,
    lineHeight: 20,
  },
  monthLabel: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  pressed: {
    opacity: 0.8,
  },
  chips: {
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.surface,
    borderWidth: 1,
    borderColor: design.border,
  },
  chipActive: {
    backgroundColor: design.card,
    borderColor: design.card,
  },
  chipText: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  chipTextActive: {
    color: design.surface,
  },
  searchBox: {
    justifyContent: 'center',
  },
  search: {
    height: 42,
    paddingLeft: 16,
    paddingRight: 42,
    borderRadius: 16,
    backgroundColor: design.surface,
    borderWidth: 1,
    borderColor: design.border,
    color: design.ink,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  searchClear: {
    position: 'absolute',
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.tile,
  },
  searchClearGlyph: {
    color: design.card,
    fontFamily: fonts.medium,
    fontSize: 17,
    lineHeight: 19,
  },
  listBox: {
    backgroundColor: design.surface,
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 12,
    overflow: 'hidden',
  },
  listContent: {
    paddingBottom: 2,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
  },
  addPrimary: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.card,
  },
  addPrimaryText: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  addSecondary: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.surface,
    borderWidth: 1,
    borderColor: design.border,
  },
  addSecondaryText: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
});
