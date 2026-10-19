import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HintCard } from '@/components/hint-card';
import { MessageDialog } from '@/components/message-dialog';
import { BAR_COLORS, BarList } from '@/features/analytics/components/bar-list';
import { MonthBars } from '@/features/analytics/components/month-bars';
import { PaymentsCalendar } from '@/features/analytics/components/payments-calendar';
import { EmptyHint, SectionCard } from '@/features/analytics/components/section-card';
import { StatCard } from '@/features/analytics/components/stat-card';
import {
  averageChecks,
  buildForecast,
  buildMonthCsv,
  categoryBreakdown,
  compareMonths,
  endOfMonth,
  expensesOfMonth,
  incomeBreakdown,
  incomesOfMonth,
  isSameMonth,
  monthTitle,
  paymentsTotal,
  shiftMonth,
  startOfMonth,
  subscriptionMonthlyTotal,
  sumExpenses,
  upcomingCharges,
} from '@/features/analytics/logic';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { subscribeToExpenses } from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';
import { subscribeToIncomes } from '@/features/incomes/repository';
import type { Income } from '@/features/incomes/types';
import { buildMonthSummary, monthlyOutcomeSeries } from '@/features/money/logic';
import { activeInMonth } from '@/features/subscriptions/logic';
import { subscribeToSubscriptions } from '@/features/subscriptions/repository';
import type { Subscription } from '@/features/subscriptions/types';
import { subscribeToUserProfile } from '@/features/user/user-document';
import { formatAmount, formatMoney } from '@/lib/format';
import { useAuthStore } from '@/store/auth-store';
import { palette, radii, softShadow } from '@/theme/palette';

/** Сколько месяцев показываем на графике динамики. */
const DYNAMIC_MONTHS = 6;

export default function AnalyticsScreen() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const router = useRouter();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [currency, setCurrency] = useState('BYN');
  const [income, setIncome] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(() => startOfMonth(new Date()));
  /** Текст ошибки выгрузки — показывается своим диалогом, а не системным. */
  const [shareError, setShareError] = useState<string | null>(null);
  // Календарь листается отдельно от отчётов: списания нужно смотреть и вперёд,
  // а расходы в будущем месяце показывать нечего.
  const [calendarMonth, setCalendarMonth] = useState(() => startOfMonth(new Date()));

  // «Сегодня» фиксируем на момент открытия экрана: прогноз не должен
  // пересчитываться на каждый рендер и «дрожать» в течение дня.
  const [now] = useState(() => new Date());

  useEffect(() => {
    if (!uid) return;

    const unsubscribers = [
      subscribeToExpenses(uid, setExpenses),
      subscribeToIncomes(uid, setIncomes),
      subscribeToSubscriptions(uid, setSubscriptions),
      // Категории нужны ради лимитов: они лежат в самих категориях.
      subscribeToCategories(uid, setCategories),
      subscribeToUserProfile(uid, (snapshot) => {
        setCurrency(snapshot.profile?.currency ?? 'BYN');
        setIncome(snapshot.profile?.monthlyIncome ?? null);
      }),
    ];

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [uid]);

  const isCurrentMonth = isSameMonth(selectedMonth, now);

  const monthExpenses = useMemo(
    () => expensesOfMonth(expenses, selectedMonth),
    [expenses, selectedMonth],
  );
  const monthIncomes = useMemo(
    () => incomesOfMonth(incomes, selectedMonth),
    [incomes, selectedMonth],
  );
  const monthTotal = useMemo(() => sumExpenses(monthExpenses), [monthExpenses]);
  const incomeSlices = useMemo(() => incomeBreakdown(monthIncomes), [monthIncomes]);
  // Подписки именно выбранного месяца. Без этого среза их стоимость попадала
  // в любой месяц — в том числе в прошлый, когда подписок ещё не было, и в
  // месяц до регистрации, где данных нет вообще.
  const monthSubscriptions = useMemo(
    () => activeInMonth(subscriptions, selectedMonth),
    [subscriptions, selectedMonth],
  );
  const subscriptionsMonthly = useMemo(
    () => subscriptionMonthlyTotal(monthSubscriptions),
    [monthSubscriptions],
  );

  // Подписки за месяц = уже оплаченное (записи журнала) + предстоящее до конца
  // месяца. В «Расходах» ниже — только оплаченное, поэтому цифры не спорят.
  const subscriptionsUpcoming = useMemo(
    () => upcomingCharges(subscriptions, now, endOfMonth(selectedMonth)).total,
    [subscriptions, now, selectedMonth],
  );
  const breakdown = useMemo(
    // Списания подписок приходят сюда обычными расходами: их дописывает журнал.
    () => categoryBreakdown(monthExpenses),
    [monthExpenses],
  );
  // Ряд считается той же формулой, что и «Расходы» ниже — вместе с подписками,
  // иначе столбик месяца не сходился бы с цифрой над графиком.
  const series = useMemo(
    () => monthlyOutcomeSeries(expenses, subscriptions, DYNAMIC_MONTHS, selectedMonth),
    [expenses, subscriptions, selectedMonth],
  );

  // Лимиты расходных категорий: id → сумма. Нужны, чтобы показать «55 из 60».
  const limitsByCategory = useMemo(
    () =>
      new Map(
        categories
          .filter((item) => item.kind === 'expense' && item.limit !== null)
          .map((item) => [item.id, item.limit ?? 0]),
      ),
    [categories],
  );
  const forecast = useMemo(
    () => buildForecast(monthExpenses, monthSubscriptions, income, selectedMonth, now),
    [monthExpenses, monthSubscriptions, income, selectedMonth, now],
  );
  // Единый расчёт месяца — тот же модуль, что на Главной и на Балансе.
  const summary = useMemo(
    () =>
      buildMonthSummary({
        incomes,
        expenses,
        subscriptions,
        plannedIncome: income,
        month: selectedMonth,
      }),
    [incomes, expenses, subscriptions, income, selectedMonth],
  );
  const comparison = useMemo(
    () => compareMonths(expenses, selectedMonth),
    [expenses, selectedMonth],
  );
  const averages = useMemo(() => averageChecks(monthExpenses), [monthExpenses]);

  /**
   * Календарь списаний собирается из журнала расходов, а не из прогноза.
   *
   * Закрашенные кружки — реальные списания месяца (записи журнала), обведённые —
   * те, что ещё предстоят до конца месяца. Итог календаря поэтому совпадает с
   * цифрой «оплачено + предстоит» в карточке подписок.
   */
  const calendarPayments = useMemo(() => {
    const calendarExpenses = expensesOfMonth(expenses, calendarMonth);
    const paid = calendarExpenses
      .filter((expense) => expense.source === 'subscription')
      .map((expense) => ({
        id: expense.id,
        day: expense.spentAt.getDate(),
        name: expense.comment || expense.categoryName,
        amount: expense.amount,
        isProjected: false,
      }));

    const upcoming = upcomingCharges(subscriptions, now, endOfMonth(calendarMonth)).items.map(
      (item) => ({
        id: `upcoming_${item.id}`,
        day: item.date.getDate(),
        name: item.name,
        amount: item.amount,
        isProjected: true,
      }),
    );

    return [...paid, ...upcoming].sort((left, right) => left.day - right.day);
  }, [expenses, subscriptions, calendarMonth, now]);

  const goToMonth = useCallback(
    (offset: number) => {
      setSelectedMonth((current) => {
        const next = shiftMonth(current, offset);
        // В будущее не ходим: там ещё нет трат.
        return next.getTime() > startOfMonth(now).getTime() ? current : next;
      });
    },
    [now],
  );

  const handleExport = useCallback(async () => {
    const csv = buildMonthCsv(monthExpenses, selectedMonth, currency, subscriptionsMonthly);

    try {
      await Share.share({
        title: `Отчёт за ${monthTitle(selectedMonth)}`,
        message: csv,
      });
    } catch {
      setShareError('Не удалось поделиться отчётом. Попробуйте ещё раз.');
    }
  }, [monthExpenses, selectedMonth, currency, subscriptionsMonthly]);

  const barItems = breakdown.map((slice, index) => {
    // Лимит лежит в самой категории — находим её по id из слайса.
    const limit = limitsByCategory.get(slice.key) ?? null;
    const overLimit = limit !== null && slice.amount > limit;

    return {
      key: slice.key,
      label: slice.name,
      icon: slice.icon,
      // Без лимита не рисуем полоску и пишем прямо, что лимита нет: иначе бар
      // выглядит как «использование бюджета», которого не задавали.
      value: limit
        ? `${formatMoney(slice.amount, currency)} из ${formatAmount(limit)} · ${Math.round((slice.amount / limit) * 100)}% лимита`
        : `${formatMoney(slice.amount, currency)} · лимита пока что нет`,
      share: limit ? Math.min(1, slice.amount / limit) : null,
      // Перерасход лимита видно сразу: строка становится красной.
      color: overLimit ? palette.danger : BAR_COLORS[index % BAR_COLORS.length],
    };
  });

  // Доходы и расходы сравниваем на общей шкале: длина полоски — доля от
  // большего из двух, иначе соотношение не читалось бы.
  const comparisonMax = Math.max(summary.income, summary.outcome);
  const comparisonItems = [
    {
      key: 'income',
      label: 'Доходы',
      icon: '📈',
      value: formatMoney(summary.income, currency),
      share: comparisonMax > 0 ? summary.income / comparisonMax : 0,
      color: palette.success,
    },
    {
      key: 'expenses',
      label: 'Расходы',
      icon: '📉',
      value: formatMoney(summary.outcome, currency),
      share: comparisonMax > 0 ? summary.outcome / comparisonMax : 0,
      color: palette.danger,
    },
  ];

  const incomeBarItems = incomeSlices.map((slice, index) => ({
    key: slice.key,
    label: slice.name,
    icon: slice.icon,
    value: `${formatMoney(slice.amount, currency)} · ${Math.round(slice.share * 100)}%`,
    share: slice.share,
    color: BAR_COLORS[index % BAR_COLORS.length],
  }));

  const seriesMax = series.reduce((value, point) => Math.max(value, point.amount), 0);

  const forecastHint =
    forecast.income === null
      ? 'Доход не указан, сравнить не с чем. Его можно задать в профиле.'
      : forecast.overBy !== null
        ? `Это на ${formatMoney(forecast.overBy, currency)} больше дохода.`
        : `Доход ${formatMoney(forecast.income, currency)} — пока укладываетесь.`;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Аналитика</Text>
            <Text style={styles.subtitle}>{monthTitle(selectedMonth)}</Text>
          </View>
        </View>

        <View style={styles.monthSwitcher}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Предыдущий месяц"
            onPress={() => goToMonth(-1)}
            style={styles.monthButton}>
            <Text style={styles.monthButtonText}>‹</Text>
          </Pressable>

          <Text style={styles.monthLabel}>{monthTitle(selectedMonth)}</Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Следующий месяц"
            disabled={isCurrentMonth}
            onPress={() => goToMonth(1)}
            style={[styles.monthButton, isCurrentMonth && styles.monthButtonDisabled]}>
            <Text style={styles.monthButtonText}>›</Text>
          </Pressable>
        </View>

        {expenses.length === 0 ? (
          <HintCard
            icon="📊"
            text="Пока нечего считать. Запишите первую трату — здесь появятся разбивка по категориям, динамика и календарь списаний."
            actionLabel="Записать расход"
            onPress={() => router.push('/add-expense')}
          />
        ) : null}

        {/* 3. Подписки за месяц: оплаченное плюс предстоящее */}
        <StatCard
          label="Подписки за месяц"
          value={formatMoney(summary.subscriptionsCharged + subscriptionsUpcoming, currency)}
          hint={
            summary.subscriptionsCharged + subscriptionsUpcoming > 0
              ? `${formatMoney(summary.subscriptionsCharged, currency)} оплачено + ${formatMoney(subscriptionsUpcoming, currency)} предстоит. В расходах — только оплаченное.`
              : 'Активных подписок нет — добавьте их в разделе «Подписки».'
          }
        />

        {/* 4. Прогноз до конца месяца (для текущего месяца) */}
        {isCurrentMonth ? (
          <StatCard
            label="Прогноз до конца месяца"
            value={formatMoney(forecast.projected, currency)}
            tone={forecast.overBy !== null ? 'danger' : 'accent'}
            hint={`${forecastHint} Потрачено ${formatMoney(forecast.spent, currency)}, темп ${formatMoney(forecast.dailyRate, currency)} в день, осталось ${forecast.daysLeft} дн.`}
          />
        ) : (
          <StatCard
            label="Расходы за месяц"
            value={formatMoney(monthTotal, currency)}
            hint={`По графику подписок: ${formatMoney(subscriptionsMonthly, currency)} — в итог не входит.`}
          />
        )}

        {/* 1. Доходы и расходы по категориям */}
        <SectionCard title="Доходы и расходы" hint={monthTitle(selectedMonth)}>
          {summary.income > 0 || summary.outcome > 0 ? (
            <View style={styles.summaryBlock}>
              <BarList items={comparisonItems} />
              <Text
                style={[
                  styles.summaryText,
                  { color: summary.left < 0 ? palette.danger : palette.success },
                ]}>
                {summary.left < 0
                  ? `Перерасход ${formatMoney(Math.abs(summary.left), currency)}: траты и подписки больше доходов.`
                  : `Осталось ${formatMoney(summary.left, currency)} после трат и подписок.`}
              </Text>
            </View>
          ) : (
            <EmptyHint>За этот месяц нет ни доходов, ни расходов.</EmptyHint>
          )}

          <View style={styles.subsection}>
            <Text style={styles.subsectionTitle}>Доходы по категориям</Text>
            {incomeBarItems.length > 0 ? (
              <BarList items={incomeBarItems} />
            ) : (
              <EmptyHint>
                Доходов за этот месяц нет. Добавьте поступление кнопкой «+ Доход».
              </EmptyHint>
            )}
          </View>

          <View style={styles.subsection}>
            <Text style={styles.subsectionTitle}>Расходы по категориям</Text>
            {barItems.length > 0 ? (
              <BarList items={barItems} />
            ) : (
              <EmptyHint>
                Трат нет. Подписки попадают сюда отдельной категорией — вместе с тратами
                они дают полную картину.
              </EmptyHint>
            )}
          </View>
        </SectionCard>

        {/* 2. Динамика расходов по месяцам */}
        <SectionCard title="Динамика расходов" hint={`${DYNAMIC_MONTHS} мес.`}>
          <MonthBars
            points={series}
            caption={
              seriesMax > 0
                ? `Больше всего за период: ${formatMoney(seriesMax, currency)}`
                : 'Пока нечего сравнивать — данных за прошлые месяцы нет.'
            }
          />
        </SectionCard>

        {/* 8. Сравнение месяцев */}
        <SectionCard title="Сравнение месяцев">
          {comparison.changePercent === null ? (
            <EmptyHint>
              В {comparison.previousMonth} трат не было — сравнивать не с чем.
            </EmptyHint>
          ) : (
            <Text style={styles.comparisonText}>
              В {comparison.currentMonth} вы потратили{' '}
              <Text
                style={[
                  styles.comparisonAccent,
                  {
                    color:
                      comparison.changePercent > 0 ? palette.danger : palette.success,
                  },
                ]}>
                на {Math.abs(Math.round(comparison.changePercent))}%{' '}
                {comparison.changePercent > 0 ? 'больше' : 'меньше'}
              </Text>
              , чем в {comparison.previousMonth}. Было{' '}
              {formatMoney(comparison.previous, currency)}, стало{' '}
              {formatMoney(comparison.current, currency)}.
            </Text>
          )}
        </SectionCard>

        {/* 9. Средний чек по категории */}
        <SectionCard title="Средний чек по категории">
          {averages.length > 0 ? (
            <View style={styles.averageList}>
              {averages.map((item) => (
                <View key={item.key} style={styles.averageRow}>
                  <Text style={styles.averageName} numberOfLines={1}>
                    {item.icon} {item.name}
                  </Text>
                  <View style={styles.averageValues}>
                    <Text style={styles.averageValue}>
                      {formatMoney(item.average, currency)}
                    </Text>
                    <Text style={styles.averageCount}>по {item.count} тратам</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <EmptyHint>
              Нужно хотя бы две траты в одной категории — тогда посчитаем средний чек.
            </EmptyHint>
          )}
        </SectionCard>

        {/* 5. Календарь списаний — листается отдельно, включая будущие месяцы */}
        <SectionCard
          title="Календарь списаний"
          action={
            <View style={styles.calendarPager}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Предыдущий месяц"
                onPress={() => setCalendarMonth((current) => shiftMonth(current, -1))}
                style={styles.pagerButton}>
                <Text style={styles.pagerText}>‹</Text>
              </Pressable>

              <Text style={styles.pagerLabel}>{monthTitle(calendarMonth)}</Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Следующий месяц"
                onPress={() => setCalendarMonth((current) => shiftMonth(current, 1))}
                style={styles.pagerButton}>
                <Text style={styles.pagerText}>›</Text>
              </Pressable>
            </View>
          }>
          <PaymentsCalendar
            month={calendarMonth}
            payments={calendarPayments}
            currency={currency}
            now={now}
            note={
              calendarPayments.length > 0
                ? `Итого за месяц: ${formatMoney(paymentsTotal(calendarPayments), currency)}. Закрашенные дни — уже списано, обведённые — предстоит.`
                : undefined
            }
          />
        </SectionCard>

        {/* 10. Экспорт отчёта */}
        <SectionCard title="Экспорт отчёта" hint="CSV">
          <Text style={styles.exportHint}>
            {monthExpenses.length} трат за {monthTitle(selectedMonth).toLowerCase()}. Файл
            откроется в таблицах: дата, категория, комментарий, сумма.
          </Text>

          <Pressable
            accessibilityRole="button"
            disabled={monthExpenses.length === 0}
            onPress={handleExport}
            style={({ pressed }) => [
              styles.exportButton,
              monthExpenses.length === 0 && styles.exportButtonDisabled,
              pressed && styles.exportButtonPressed,
            ]}>
            <Text style={styles.exportButtonText}>Поделиться CSV</Text>
          </Pressable>
        </SectionCard>
      </ScrollView>

      <MessageDialog
        visible={shareError !== null}
        title="Не удалось поделиться"
        message={shareError ?? ''}
        onClose={() => setShareError(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.background,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    gap: 2,
  },
  title: {
    color: palette.text,
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    color: palette.textMuted,
    fontSize: 13,
  },
  exportButtonPressed: {
    opacity: 0.85,
  },
  summaryBlock: {
    gap: 10,
  },
  summaryText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  subsection: {
    gap: 8,
  },
  subsectionTitle: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '600',
  },
  monthSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: radii.button,
    backgroundColor: palette.card,
    ...softShadow,
  },
  monthButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
  },
  monthButtonDisabled: {
    opacity: 0.3,
  },
  monthButtonText: {
    color: palette.accent,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 26,
  },
  monthLabel: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '600',
  },
  calendarPager: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pagerButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: palette.accentSofter,
  },
  pagerText: {
    color: palette.accent,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 21,
  },
  pagerLabel: {
    minWidth: 92,
    textAlign: 'center',
    color: palette.text,
    fontSize: 13,
    fontWeight: '600',
  },
  notice: {
    padding: 12,
    borderRadius: radii.button,
    backgroundColor: palette.accentSofter,
  },
  noticeText: {
    color: palette.text,
    fontSize: 13,
    lineHeight: 18,
  },
  comparisonText: {
    color: palette.text,
    fontSize: 14,
    lineHeight: 20,
  },
  comparisonAccent: {
    fontWeight: '700',
  },
  averageList: {
    gap: 10,
  },
  averageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  averageName: {
    flexShrink: 1,
    color: palette.text,
    fontSize: 14,
  },
  averageValues: {
    alignItems: 'flex-end',
  },
  averageValue: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '600',
  },
  averageCount: {
    color: palette.textMuted,
    fontSize: 11,
  },
  exportHint: {
    color: palette.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  exportButton: {
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: radii.button,
    backgroundColor: palette.accentSoft,
  },
  exportButtonDisabled: {
    opacity: 0.5,
  },
  exportButtonText: {
    color: palette.accent,
    fontSize: 15,
    fontWeight: '600',
  },
});
