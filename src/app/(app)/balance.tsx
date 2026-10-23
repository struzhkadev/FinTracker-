import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { MessageDialog } from '@/components/message-dialog';
import {
  expensesOfMonth,
  incomesOfMonth,
  isSameMonth,
  shiftMonth,
  startOfMonth,
} from '@/features/analytics/logic';
import { BalanceCard } from '@/features/balance/components/balance-card';
import { BalanceFilter } from '@/features/balance/components/balance-filter';
import { MoneySheet } from '@/features/balance/components/money-sheet';
import { OperationsList } from '@/features/balance/components/operations-list';
import {
  categoryOptions,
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
import type { Subscription } from '@/features/subscriptions/types';
import { subscribeToUserProfile, updateMoneySettings } from '@/features/user/user-document';
import { useTranslation } from '@/i18n';
import { formatMonthTitle } from '@/i18n/dates';
import { formatMoney } from '@/lib/format';
import { useAuthStore } from '@/store/auth-store';
import { showToast } from '@/store/toast-store';
import { palette, radii, softShadow } from '@/theme/palette';

/**
 * Экран «Баланс» — деньги и операции.
 *
 * Отвечает на вопрос «сколько у меня есть и почему»: живой остаток, итоги
 * месяца и лента доходов с расходами. Графики и сравнение месяцев живут в
 * «Аналитике», регулярные списания — в «Подписках», так что здесь только
 * баланс и записи.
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
  const [category, setCategory] = useState<string | null>(null);
  /** Поиск по уже загруженной ленте: без запросов к базе, работает офлайн. */
  const [query, setQuery] = useState('');
  /** Операция, о удалении которой спрашиваем подтверждение. */
  const [pendingDelete, setPendingDelete] = useState<Operation | null>(null);
  const [isEditingBalance, setIsEditingBalance] = useState(false);

  // «Сегодня» фиксируем на момент открытия: граница текущего месяца не должна
  // пересчитываться на каждый рендер.
  const [now] = useState(() => new Date());

  useEffect(() => {
    if (!uid) return;

    const unsubscribers = [
      subscribeToExpenses(uid, setExpenses),
      subscribeToIncomes(uid, setIncomes),
      // Подписки нужны для итога месяца: это такой же отток денег, как траты.
      subscribeToSubscriptions(uid, setSubscriptions),
      subscribeToGoals(uid, setGoals),
      // Категории нужны только ради ключей пресетов: по ним лента и фильтр
      // показывают переведённые названия, а не текст, сохранённый при вводе.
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

  // Названия операций переводим сразу: лента, фильтр и поиск должны работать
  // с одной и той же подписью. Свои категории и старые записи без ключа
  // остаются текстом пользователя — его данные не переводим.
  const localizedOperations = useMemo(
    () =>
      operations.map((operation) => ({
        ...operation,
        title: operationTitle(operation, categoriesList, t),
      })),
    [operations, categoriesList, t],
  );

  // Итоги в шапке всегда за месяц целиком: фильтр сужает список, но не цифры —
  // иначе «Осталось» переставало бы означать «осталось за месяц». Считаются они
  // тем же модулем, что на Главной и в аналитике, поэтому цифры совпадают.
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

  // Фильтр направления влияет и на список категорий: при выборе «Доходы»
  // показывать расходные категории бессмысленно.
  const categories = useMemo(
    () => categoryOptions(filterOperations(localizedOperations, kind, null)),
    [localizedOperations, kind],
  );

  const groups = useMemo(
    () => groupByDay(filterOperations(localizedOperations, kind, category, query)),
    [localizedOperations, kind, category, query],
  );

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
    // Категории у каждого месяца свои, поэтому фильтр по категории сбрасываем.
    setCategory(null);
  }

  function changeKind(next: FilterKind) {
    setKind(next);
    setCategory(null);
  }

  /**
   * Удаление операции — с подтверждением в оформлении приложения.
   *
   * Свайп просит подтверждение, а не удаляет сразу: случайное касание не должно
   * стирать запись, которую уже нельзя вернуть. Серверного ответа не ждём:
   * офлайн запись уходит в локальную очередь, а строка исчезает сразу.
   */
  function handleDelete(operation: Operation) {
    setPendingDelete(operation);
  }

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

    // Подтверждения сервера тоже не ждём — по той же причине, что и при удалении.
    void updateMoneySettings(uid, {
      currentBalance: value.startingBalance,
      monthlyIncome: value.monthlyIncome,
    }).catch((cause: unknown) => reportFailure(cause, t('balance.action.saveAmounts')));
    setIsEditingBalance(false);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BalanceCard
          balance={balance}
          currency={currency}
          language={language}
          summary={summary}
          goalsSaved={goalsSaved}
          monthlyIncome={monthlyIncome}
          onEditMoney={() => setIsEditingBalance(true)}
          onOpenGoals={() => router.push('/goals')}
        />

        <View style={styles.monthSwitcher}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('balance.prevMonth')}
            onPress={() => goToMonth(-1)}
            style={styles.monthButton}>
            <Text style={styles.monthButtonText}>‹</Text>
          </Pressable>

          <Text style={styles.monthLabel}>{formatMonthTitle(selectedMonth, language)}</Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('balance.nextMonth')}
            disabled={isCurrentMonth}
            onPress={() => goToMonth(1)}
            style={[styles.monthButton, isCurrentMonth && styles.monthButtonDisabled]}>
            <Text style={styles.monthButtonText}>›</Text>
          </Pressable>
        </View>

        <BalanceFilter
          kind={kind}
          onKindChange={changeKind}
          categories={categories}
          category={category}
          onCategoryChange={setCategory}
        />

        {/* Поиск по ленте: по категории, комментарию и сумме. */}
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('balance.search')}
          placeholderTextColor={palette.textMuted}
          style={styles.search}
          returnKeyType="search"
        />

        {groups.length > 0 ? (
          <OperationsList
            groups={groups}
            language={language}
            onDelete={handleDelete}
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

      {/* Кнопки ввода закреплены внизу: это действие на каждый день, и до него
          не должно быть нужды докручивать список. */}
      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/add-expense')}
          style={({ pressed }) => [
            styles.addButton,
            { backgroundColor: palette.accent },
            pressed && styles.addButtonPressed,
          ]}>
          <Text style={[styles.addButtonText, { color: palette.card }]}>
            {t('balance.addExpense')}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/add-income')}
          style={({ pressed }) => [
            styles.addButton,
            { backgroundColor: palette.successSoft },
            pressed && styles.addButtonPressed,
          ]}>
          <Text style={[styles.addButtonText, { color: palette.success }]}>
            {t('balance.addIncome')}
          </Text>
        </Pressable>
      </View>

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
  );
}

const styles = StyleSheet.create({
  search: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: radii.button,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    backgroundColor: palette.card,
    color: palette.text,
    fontSize: 14,
  },
  safeArea: {
    flex: 1,
    backgroundColor: palette.background,
  },
  content: {
    gap: 16,
    padding: 16,
    paddingBottom: 24,
  },
  monthSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  monthButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    backgroundColor: palette.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  monthButtonDisabled: {
    opacity: 0.4,
  },
  monthButtonText: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '600',
  },
  monthLabel: {
    minWidth: 150,
    textAlign: 'center',
    color: palette.text,
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: palette.background,
  },
  addButton: {
    flex: 1,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    ...softShadow,
  },
  addButtonPressed: {
    opacity: 0.85,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
