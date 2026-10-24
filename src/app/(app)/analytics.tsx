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
  paymentsTotal,
  shiftMonth,
  startOfMonth,
  subscriptionMonthlyTotal,
  sumExpenses,
  upcomingCharges,
} from '@/features/analytics/logic';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { SUBSCRIPTION_CATEGORY_ID, subscribeToExpenses } from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';
import { subscribeToIncomes } from '@/features/incomes/repository';
import type { Income } from '@/features/incomes/types';
import { buildMonthSummary, monthlyOutcomeSeries } from '@/features/money/logic';
import { activeInMonth } from '@/features/subscriptions/logic';
import { subscribeToSubscriptions } from '@/features/subscriptions/repository';
import type { Subscription } from '@/features/subscriptions/types';
import { subscribeToUserProfile } from '@/features/user/user-document';
import { presetLabel, useTranslation } from '@/i18n';
import { formatMonthInSentence, formatMonthTitle } from '@/i18n/dates';
import { formatAmount, formatDays, formatMoney } from '@/lib/format';
import { useAuthStore } from '@/store/auth-store';
import { palette, radii, softShadow } from '@/theme/palette';

/** Сколько месяцев показываем на графике динамики. */
const DYNAMIC_MONTHS = 6;

export default function AnalyticsScreen() {
  const { t, plural, language } = useTranslation();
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
    () => monthlyOutcomeSeries(expenses, subscriptions, DYNAMIC_MONTHS, selectedMonth, language),
    [expenses, subscriptions, selectedMonth, language],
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
  // Ключи перевода категорий: в записях лежит денормализованное название на
  // языке ввода, а ключ — только в самой категории. Старые категории ключа не
  // имеют, тогда показываем сохранённое название (см. docs/03-localization.md).
  const presetKeyByCategoryId = useMemo(
    () => new Map(categories.map((item) => [item.id, item.presetKey])),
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
    () => compareMonths(expenses, selectedMonth, language),
    [expenses, selectedMonth, language],
  );
  const averages = useMemo(() => averageChecks(monthExpenses), [monthExpenses]);

  /** Название расходной категории для отчёта: пресет переводим, своё — как есть. */
  const expenseCategoryLabel = useCallback(
    (idOrName: string, fallback: string) => {
      // Списания подписок идут служебной категорией: её нет в коллекции категорий.
      if (idOrName === SUBSCRIPTION_CATEGORY_ID) return t('category.subscriptions');
      return presetLabel(presetKeyByCategoryId.get(idOrName) ?? null, fallback, t);
    },
    [presetKeyByCategoryId, t],
  );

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
        // В комментарии списания лежит название подписки — это данные, не переводим.
        name: expense.comment || expenseCategoryLabel(expense.categoryId, expense.categoryName),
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
  }, [expenses, subscriptions, calendarMonth, now, expenseCategoryLabel]);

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
    const csv = buildMonthCsv(
      monthExpenses,
      selectedMonth,
      currency,
      subscriptionsMonthly,
      language,
      // Категорию в файле показываем на языке интерфейса: в записи лежит
      // название, зафиксированное при вводе, а не текущий перевод.
      (expense) => expenseCategoryLabel(expense.categoryId, expense.categoryName),
    );

    try {
      await Share.share({
        title: t('analytics.shareTitle', {
          month: formatMonthTitle(selectedMonth, language),
        }),
        message: csv,
      });
    } catch {
      setShareError(t('analytics.shareFailedText'));
    }
  }, [monthExpenses, selectedMonth, currency, subscriptionsMonthly, t, language, expenseCategoryLabel]);

  const barItems = breakdown.map((slice, index) => {
    // Лимит лежит в самой категории — находим её по id из слайса.
    const limit = limitsByCategory.get(slice.key) ?? null;
    const overLimit = limit !== null && slice.amount > limit;
    const percent = limit ? Math.round((slice.amount / limit) * 100) : 0;

    return {
      key: slice.key,
      label: expenseCategoryLabel(slice.key, slice.name),
      icon: slice.icon,
      // Без лимита не рисуем полоску и пишем прямо, что лимита нет: иначе бар
      // выглядит как «использование бюджета», которого не задавали.
      value: limit
        ? t('analytics.withinLimit', {
            amount: formatMoney(slice.amount, currency, language),
            limit: formatAmount(limit, language),
            percent,
          })
        : t('analytics.noLimit', { amount: formatMoney(slice.amount, currency, language) }),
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
      label: t('analytics.income'),
      icon: '📈',
      value: formatMoney(summary.income, currency, language),
      share: comparisonMax > 0 ? summary.income / comparisonMax : 0,
      color: palette.success,
    },
    {
      key: 'expenses',
      label: t('analytics.expenses'),
      icon: '📉',
      value: formatMoney(summary.outcome, currency, language),
      share: comparisonMax > 0 ? summary.outcome / comparisonMax : 0,
      color: palette.danger,
    },
  ];

  const incomeBarItems = incomeSlices.map((slice, index) => ({
    key: slice.key,
    // У дохода ключ источника лежит в самой записи: `salary` → `income.salary`.
    label: presetLabel(`income.${slice.key}`, slice.name, t),
    icon: slice.icon,
    value: `${formatMoney(slice.amount, currency, language)} · ${Math.round(slice.share * 100)}%`,
    share: slice.share,
    color: BAR_COLORS[index % BAR_COLORS.length],
  }));

  const seriesMax = series.reduce((value, point) => Math.max(value, point.amount), 0);

  const forecastHint =
    forecast.income === null
      ? t('analytics.forecastNoIncome')
      : forecast.overBy !== null
        ? t('analytics.forecastOver', {
            amount: formatMoney(forecast.overBy, currency, language),
          })
        : t('analytics.forecastWithin', {
            amount: formatMoney(forecast.income, currency, language),
          });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>{t('tabs.analytics')}</Text>
            <Text style={styles.subtitle}>{formatMonthTitle(selectedMonth, language)}</Text>
          </View>
        </View>

        <View style={styles.monthSwitcher}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('calendar.prev')}
            onPress={() => goToMonth(-1)}
            style={styles.monthButton}>
            <Text style={styles.monthButtonText}>‹</Text>
          </Pressable>

          <Text style={styles.monthLabel}>{formatMonthTitle(selectedMonth, language)}</Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('calendar.next')}
            disabled={isCurrentMonth}
            onPress={() => goToMonth(1)}
            style={[styles.monthButton, isCurrentMonth && styles.monthButtonDisabled]}>
            <Text style={styles.monthButtonText}>›</Text>
          </Pressable>
        </View>

        {expenses.length === 0 ? (
          <HintCard
            icon="📊"
            text={t('analytics.notice')}
            actionLabel={t('analytics.noticeAction')}
            onPress={() => router.push('/add-expense')}
          />
        ) : null}

        {/* 3. Подписки за месяц: оплаченное плюс предстоящее */}
        <StatCard
          label={t('analytics.subscriptionsMonth')}
          value={formatMoney(
            summary.subscriptionsCharged + subscriptionsUpcoming,
            currency,
            language,
          )}
          hint={
            summary.subscriptionsCharged + subscriptionsUpcoming > 0
              ? t('analytics.subscriptionsHint', {
                  paid: formatMoney(summary.subscriptionsCharged, currency, language),
                  upcoming: formatMoney(subscriptionsUpcoming, currency, language),
                })
              : t('analytics.subscriptionsEmpty')
          }
        />

        {/* 4. Прогноз до конца месяца (для текущего месяца) */}
        {isCurrentMonth ? (
          <StatCard
            label={t('analytics.forecast')}
            value={formatMoney(forecast.projected, currency, language)}
            tone={forecast.overBy !== null ? 'danger' : 'accent'}
            hint={`${forecastHint} ${t('analytics.forecastDetail', {
              spent: formatMoney(forecast.spent, currency, language),
              rate: formatMoney(forecast.dailyRate, currency, language),
              days: formatDays(forecast.daysLeft, language),
            })}`}
          />
        ) : (
          <StatCard
            label={t('analytics.monthSpent')}
            value={formatMoney(monthTotal, currency, language)}
            hint={t('analytics.monthSpentHint', {
              amount: formatMoney(subscriptionsMonthly, currency, language),
            })}
          />
        )}

        {/* 1. Доходы и расходы по категориям */}
        <SectionCard
          title={t('analytics.incomeAndExpenses')}
          hint={formatMonthTitle(selectedMonth, language)}>
          {summary.income > 0 || summary.outcome > 0 ? (
            <View style={styles.summaryBlock}>
              <BarList items={comparisonItems} />
              <Text
                style={[
                  styles.summaryText,
                  { color: summary.left < 0 ? palette.danger : palette.success },
                ]}>
                {summary.left < 0
                  ? t('analytics.overspent', {
                      amount: formatMoney(Math.abs(summary.left), currency, language),
                    })
                  : t('analytics.left', {
                      amount: formatMoney(summary.left, currency, language),
                    })}
              </Text>
            </View>
          ) : (
            <EmptyHint>{t('analytics.noMoney')}</EmptyHint>
          )}

          <View style={styles.subsection}>
            <Text style={styles.subsectionTitle}>{t('analytics.incomeByCategory')}</Text>
            {incomeBarItems.length > 0 ? (
              <BarList items={incomeBarItems} />
            ) : (
              <EmptyHint>{t('analytics.noIncome')}</EmptyHint>
            )}
          </View>

          <View style={styles.subsection}>
            <Text style={styles.subsectionTitle}>{t('analytics.expensesByCategory')}</Text>
            {barItems.length > 0 ? (
              <BarList items={barItems} />
            ) : (
              <EmptyHint>{t('analytics.noExpenses')}</EmptyHint>
            )}
          </View>
        </SectionCard>

        {/* 2. Динамика расходов по месяцам */}
        <SectionCard
          title={t('analytics.dynamics')}
          hint={t('analytics.monthsHint', { count: DYNAMIC_MONTHS })}>
          <MonthBars
            points={series}
            caption={
              seriesMax > 0
                ? t('analytics.dynamicsMax', {
                    amount: formatMoney(seriesMax, currency, language),
                  })
                : t('analytics.dynamicsEmpty')
            }
          />
        </SectionCard>

        {/* 8. Сравнение месяцев */}
        <SectionCard title={t('analytics.comparison')}>
          {comparison.changePercent === null ? (
            <EmptyHint>
              {t('analytics.comparisonEmpty', { month: comparison.previousMonth })}
            </EmptyHint>
          ) : (
            <Text style={styles.comparisonText}>
              {t('analytics.comparisonBefore', { month: comparison.currentMonth })}
              <Text
                style={[
                  styles.comparisonAccent,
                  {
                    color:
                      comparison.changePercent > 0 ? palette.danger : palette.success,
                  },
                ]}>
                {comparison.changePercent > 0
                  ? t('analytics.comparisonMore', {
                      percent: Math.abs(Math.round(comparison.changePercent)),
                    })
                  : t('analytics.comparisonLess', {
                      percent: Math.abs(Math.round(comparison.changePercent)),
                    })}
              </Text>
              {t('analytics.comparisonAfter', {
                month: comparison.previousMonth,
                previous: formatMoney(comparison.previous, currency, language),
                current: formatMoney(comparison.current, currency, language),
              })}
            </Text>
          )}
        </SectionCard>

        {/* 9. Средний чек по категории */}
        <SectionCard title={t('analytics.average')}>
          {averages.length > 0 ? (
            <View style={styles.averageList}>
              {averages.map((item) => (
                <View key={item.key} style={styles.averageRow}>
                  <Text style={styles.averageName} numberOfLines={1}>
                    {item.icon} {expenseCategoryLabel(item.key, item.name)}
                  </Text>
                  <View style={styles.averageValues}>
                    <Text style={styles.averageValue}>
                      {formatMoney(item.average, currency, language)}
                    </Text>
                    <Text style={styles.averageCount}>
                      {t('analytics.averageCount', { count: item.count })}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <EmptyHint>{t('analytics.averageEmpty')}</EmptyHint>
          )}
        </SectionCard>

        {/* 5. Календарь списаний — листается отдельно, включая будущие месяцы */}
        <SectionCard
          title={t('analytics.calendar')}
          action={
            <View style={styles.calendarPager}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('calendar.prev')}
                onPress={() => setCalendarMonth((current) => shiftMonth(current, -1))}
                style={styles.pagerButton}>
                <Text style={styles.pagerText}>‹</Text>
              </Pressable>

              <Text style={styles.pagerLabel}>{formatMonthTitle(calendarMonth, language)}</Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('calendar.next')}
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
                ? t('analytics.calendarNote', {
                    total: formatMoney(paymentsTotal(calendarPayments), currency, language),
                  })
                : undefined
            }
          />
        </SectionCard>

        {/* 10. Экспорт отчёта */}
        <SectionCard title={t('analytics.export')} hint="CSV">
          <Text style={styles.exportHint}>
            {t('analytics.exportHint', {
              count: plural('expenses', monthExpenses.length),
              month: formatMonthInSentence(selectedMonth, language),
            })}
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
            <Text style={styles.exportButtonText}>{t('analytics.shareCsv')}</Text>
          </Pressable>
        </SectionCard>
      </ScrollView>

      <MessageDialog
        visible={shareError !== null}
        title={t('analytics.shareFailed')}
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
