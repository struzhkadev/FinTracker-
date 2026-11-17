import { useRouter } from 'expo-router';
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HintCard } from '@/components/hint-card';
import { MessageDialog } from '@/components/message-dialog';
import {
  CategoryDonut,
  CHART_COLORS,
  ChartCard,
  CheckGrid,
  LimitRing,
} from '@/features/analytics/components/charts';
import { MonthBars } from '@/features/analytics/components/month-bars';
import { PaymentsCalendar } from '@/features/analytics/components/payments-calendar';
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
  isoDate,
  paymentsForMonth,
  paymentsTotal,
  shiftMonth,
  startOfMonth,
  sumExpenses,
  sumIncomes,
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
import { formatMonthTitle } from '@/i18n/dates';
import { formatMoney } from '@/lib/format';
import { useAuthStore } from '@/store/auth-store';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';


/** Сколько месяцев истории держим для графика: окно показывает четыре, остальное листается. */
const HISTORY_MONTHS = 12;

/**
 * Экран «Аналитика» — отчёты месяца в оформлении макета.
 *
 * Верхний линейный график из макета не переносим: динамика уже есть отдельной
 * карточкой по месяцам. Сравнение месяцев остаётся текстом — проценты читаются
 * лучше, чем ещё один столбик.
 */
export default function AnalyticsScreen() {
  const { t, language } = useTranslation();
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
  /** Категория расходов, для которой раскрыт лимит. */
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  /** Месяц на графике «доходы и расходы по месяцам», по которому показаны подробности. */
  const [selectedBarMonth, setSelectedBarMonth] = useState<string | null>(null);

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

  /**
   * Расчёты отчёта отстают от выбранного месяца на один кадр: заголовок и
   * пилюля меняются мгновенно, а цифры догоняют их следующим рендером. Так
   * свайп не показывает «старый месяц со старыми числами», который потом
   * перерисовывается целиком.
   */
  const deferredMonth = useDeferredValue(selectedMonth);

  /**
   * Записи, разложенные по месяцам один раз.
   *
   * Раньше каждый пересчёт прогонял весь журнал через фильтр по дате, и при
   * свайпе месяца страница заметно «задумывалась». Теперь выборка месяца — это
   * чтение из готовой карты, поэтому экран перерисовывается сразу.
   */
  const expensesByMonth = useMemo(() => {
    const map = new Map<string, Expense[]>();
    for (const item of expenses) {
      const key = `${item.spentAt.getFullYear()}-${item.spentAt.getMonth()}`;
      const bucket = map.get(key);
      if (bucket) bucket.push(item);
      else map.set(key, [item]);
    }
    return map;
  }, [expenses]);

  const incomesByMonth = useMemo(() => {
    const map = new Map<string, Income[]>();
    for (const item of incomes) {
      const key = `${item.receivedAt.getFullYear()}-${item.receivedAt.getMonth()}`;
      const bucket = map.get(key);
      if (bucket) bucket.push(item);
      else map.set(key, [item]);
    }
    return map;
  }, [incomes]);

  const monthOf = (date: Date) => `${date.getFullYear()}-${date.getMonth()}`;

  const monthExpenses = useMemo(
    () => expensesByMonth.get(monthOf(deferredMonth)) ?? [],
    [expensesByMonth, deferredMonth],
  );
  const monthIncomes = useMemo(
    () => incomesByMonth.get(monthOf(deferredMonth)) ?? [],
    [incomesByMonth, deferredMonth],
  );
  const monthTotal = useMemo(() => sumExpenses(monthExpenses), [monthExpenses]);
  const incomeSlices = useMemo(() => incomeBreakdown(monthIncomes), [monthIncomes]);
  // Подписки именно выбранного месяца. Без этого среза их стоимость попадала
  // в любой месяц — в том числе в прошлый, когда подписок ещё не было.
  const monthSubscriptions = useMemo(
    () => activeInMonth(subscriptions, deferredMonth),
    [subscriptions, deferredMonth],
  );
  // Подписки за месяц = уже оплаченное (записи журнала) + предстоящее до конца
  // месяца. В «Расходах» ниже — только оплаченное, поэтому цифры не спорят.
  const subscriptionsUpcoming = useMemo(
    () => upcomingCharges(subscriptions, now, endOfMonth(deferredMonth)).total,
    [subscriptions, now, deferredMonth],
  );
  const breakdown = useMemo(
    // Списания подписок приходят сюда обычными расходами: их дописывает журнал.
    () => categoryBreakdown(monthExpenses),
    [monthExpenses],
  );
  // Ряд считается той же формулой, что и «Расходы» ниже — вместе с подписками,
  // иначе столбик месяца не сходился бы с цифрой над графиком. Глубина — вся
  // история: окно графика показывает четыре месяца, остальное листается.
  const series = useMemo(
    () => monthlyOutcomeSeries(expenses, subscriptions, HISTORY_MONTHS, deferredMonth, language),
    [expenses, subscriptions, deferredMonth, language],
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
  // языке ввода, а ключ — только в самой категории.
  const presetKeyByCategoryId = useMemo(
    () => new Map(categories.map((item) => [item.id, item.presetKey])),
    [categories],
  );
  const forecast = useMemo(
    () => buildForecast(monthExpenses, monthSubscriptions, income, deferredMonth, now),
    [monthExpenses, monthSubscriptions, income, deferredMonth, now],
  );
  // Единый расчёт месяца — тот же модуль, что на Главной и на Балансе.
  const summary = useMemo(
    () =>
      buildMonthSummary({
        incomes,
        expenses,
        subscriptions,
        plannedIncome: income,
        month: deferredMonth,
      }),
    [incomes, expenses, subscriptions, income, deferredMonth],
  );
  const comparison = useMemo(
    () => compareMonths(expenses, deferredMonth, language),
    [expenses, deferredMonth, language],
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
   * те, что ещё предстоят до конца месяца.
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

    // Только внутри выбранного месяца: иначе одно и то же будущее списание
    // попадало в каждый следующий месяц и завышало его итог.
    const monthStart = startOfMonth(calendarMonth);
    const lowerBound = now.getTime() > monthStart.getTime() ? now : monthStart;
    const upcoming = upcomingCharges(
      subscriptions,
      lowerBound,
      endOfMonth(calendarMonth),
    ).items.map((item) => ({
      id: `upcoming_${item.id}`,
      day: item.date.getDate(),
      name: item.name,
      amount: item.amount,
      isProjected: true,
    }));

    // Будущие месяцы: у подписки ещё нет следующей даты в этом месяце, но она
    // там будет по графику. Без этого календарь вперёд был пустым.
    const projected = paymentsForMonth(subscriptions, calendarMonth)
      .filter((payment) => {
        const alreadyPaid = paid.some(
          (item) => item.name === payment.name && item.day === payment.day,
        );
        const alreadyUpcoming = upcoming.some((item) => item.day === payment.day && item.name === payment.name);
        return !alreadyPaid && !alreadyUpcoming;
      })
      .map((payment) => ({
        id: `planned_${payment.id}`,
        day: payment.day,
        name: payment.name,
        amount: payment.amount,
        isProjected: true,
      }));

    return [...paid, ...upcoming, ...projected].sort((left, right) => left.day - right.day);
  }, [expenses, subscriptions, calendarMonth, now, expenseCategoryLabel]);

  const goToMonth = useCallback(
    (offset: number) => {
      setSelectedMonth((current) => {
        const next = shiftMonth(current, offset);
        // В будущее не ходим: там ещё нет трат.
        return next.getTime() > startOfMonth(now).getTime() ? current : next;
      });
      setSelectedCategory(null);
      // Новый месяц — новые столбики: подсветка прежнего месяца больше не нужна.
      setSelectedBarMonth(null);
    },
    [now],
  );

  /**
   * Смена месяца с «перелистыванием»: старый месяц уезжает в сторону и гаснет,
   * новый приезжает с противоположной стороны.
   *
   * Стрелки и свайп вызывают одно и то же, поэтому жест и кнопка ощущаются
   * одинаково.
   */
  const [monthFade] = useState(() => new Animated.Value(1));
  const [monthShift] = useState(() => new Animated.Value(0));

  const changeMonth = useCallback(
    (delta: number) => {
      // Месяц меняем сразу, а не после анимации: иначе на мгновение виден
      // прежний месяц, и кажется, что свайп не сработал.
      goToMonth(delta);
      monthShift.setValue(delta > 0 ? 28 : -28);
      monthFade.setValue(0.35);
      Animated.parallel([
        Animated.timing(monthFade, { toValue: 1, duration: 170, useNativeDriver: true }),
        Animated.timing(monthShift, { toValue: 0, duration: 170, useNativeDriver: true }),
      ]).start();
    },
    [goToMonth, monthFade, monthShift],
  );

  /**
   * Свайп по пилюле месяца: влево — следующий месяц, вправо — предыдущий.
   *
   * Порог в 40 точек отсекает случайные касания при прокрутке страницы, а
   * проверка `dx > dy` не даёт перехватывать вертикальный жест.
   */
  const monthSwipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx < -40) changeMonth(1);
          else if (gesture.dx > 40) changeMonth(-1);
        },
      }),
    [changeMonth],
  );

  const handleExport = useCallback(async () => {
    const csv = buildMonthCsv(
      monthExpenses,
      deferredMonth,
      currency,
      // Факт уже внутри «Итого расходов», предстоящее — отдельной справочной
      // строкой, чтобы читатель не сложил одно и то же дважды.
      summary.subscriptionsCharged,
      subscriptionsUpcoming,
      language,
      // Категорию в файле показываем на языке интерфейса.
      (expense) => expenseCategoryLabel(expense.categoryId, expense.categoryName),
    );

    try {
      await Share.share({
        title: t('analytics.shareTitle', {
          month: formatMonthTitle(deferredMonth, language),
        }),
        message: csv,
      });
    } catch {
      setShareError(t('analytics.shareFailedText'));
    }
  }, [monthExpenses, deferredMonth, currency, summary, subscriptionsUpcoming, t, language, expenseCategoryLabel]);

  // --- данные для графиков --------------------------------------------------

  const incomeDonut = useMemo(
    () =>
      incomeSlices.map((slice, index) => ({
        key: slice.key,
        label: presetLabel(`income.${slice.key}`, slice.name, t),
        value: slice.amount,
        color: CHART_COLORS[index % CHART_COLORS.length],
      })),
    [incomeSlices, t],
  );

  const expenseDonut = useMemo(
    () =>
      breakdown.map((slice, index) => ({
        key: slice.key,
        label: expenseCategoryLabel(slice.key, slice.name),
        value: slice.amount,
        color: CHART_COLORS[index % CHART_COLORS.length],
      })),
    [breakdown, expenseCategoryLabel],
  );

  /** Выбранная категория расходов и её лимит — для кольца лимита. */
  const limitSlice = useMemo(() => {
    if (!selectedCategory) return null;
    const slice = expenseDonut.find((item) => item.key === selectedCategory);
    if (!slice) return null;
    return { slice, limit: limitsByCategory.get(selectedCategory) ?? null };
  }, [selectedCategory, expenseDonut, limitsByCategory]);

  const averageBars = useMemo(
    () =>
      averages.map((item) => ({
        key: item.key,
        icon: item.icon,
        label: expenseCategoryLabel(item.key, item.name),
        average: item.average,
        count: item.count,
      })),
    [averages, expenseCategoryLabel],
  );

  // Доходы и расходы по месяцам: расходы берём из готового ряда (вместе с
  // подписками), доходы считаем по тем же месяцам — чтобы столбики совпадали.
  const monthlyChart = useMemo(
    () =>
      series.map((point) => ({
        key: isoDate(point.monthStart),
        label: point.label,
        title: formatMonthTitle(point.monthStart, language),
        income: sumIncomes(incomesOfMonth(incomes, point.monthStart)),
        expense: point.amount,
      })),
    [series, incomes, language],
  );

  const forecastHint =
    forecast.income === null
      ? t('analytics.forecastNoIncome')
      : forecast.overBy !== null
        ? t('analytics.forecastOver', { amount: formatMoney(forecast.overBy, currency, language) })
        : t('analytics.forecastWithin', {
            amount: formatMoney(forecast.income, currency, language),
          });

  return (
    <SafeAreaView style={styles.flex} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>{t('tabs.analytics')}</Text>

          {/* Месяц: пилюля с макета; листается и стрелками, и свайпом в сторону. */}
          <View style={styles.monthPill} {...monthSwipe.panHandlers}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('calendar.prev')}
              onPress={() => changeMonth(-1)}
              hitSlop={8}
              style={({ pressed }) => [styles.pillArrow, pressed && styles.pressed]}>
              <Text style={styles.pillArrowText}>‹</Text>
            </Pressable>

            <Animated.Text
              style={[
                styles.pillLabel,
                { opacity: monthFade, transform: [{ translateX: monthShift }] },
              ]}>
              {formatMonthTitle(selectedMonth, language)}
            </Animated.Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('calendar.next')}
              disabled={isCurrentMonth}
              onPress={() => changeMonth(1)}
              hitSlop={8}
              style={({ pressed }) => [
                styles.pillArrow,
                isCurrentMonth && styles.pillArrowDisabled,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.pillArrowText}>›</Text>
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

          {/* Подписки за месяц: списания из журнала + предстоящие до конца месяца.
              Та же цифра уходит в CSV — раньше там считалась «месячная доля года». */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('analytics.subscriptionsMonth')}</Text>
            <Text style={styles.bigValue}>
              {formatMoney(
                summary.subscriptionsCharged + subscriptionsUpcoming,
                currency,
                language,
              )}
            </Text>
            <Text style={styles.cardHint}>
              {t('analytics.subscriptionsHint', {
                paid: formatMoney(summary.subscriptionsCharged, currency, language),
                upcoming: formatMoney(subscriptionsUpcoming, currency, language),
              })}
            </Text>
          </View>

          {/* Прогноз (текущий месяц) или потрачено (прошлый) */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {isCurrentMonth ? t('analytics.forecast') : t('analytics.monthSpent')}
            </Text>
            <Text style={styles.bigValue}>
              {isCurrentMonth
                ? formatMoney(forecast.projected, currency, language)
                : formatMoney(monthTotal, currency, language)}
            </Text>
            {isCurrentMonth ? <Text style={styles.cardHint}>{forecastHint}</Text> : null}
          </View>

          {/* Доходы по категориям — кольцо */}
          <ChartCard title={t('analytics.incomeByCategory')}>
            {incomeDonut.length > 0 ? (
              <CategoryDonut
                slices={incomeDonut}
                centerTitle={t('analytics.income')}
                centerValue={formatMoney(summary.income, currency, language)}
              />
            ) : (
              <Text style={styles.empty}>{t('analytics.noIncome')}</Text>
            )}
          </ChartCard>

          {/* Расходы по категориям — кольцо + лимит выбранной категории */}
          <ChartCard
            title={t('analytics.expensesByCategory')}
            subtitle={expenseDonut.length > 0 ? t('analytics.tapSliceHint') : undefined}>
            {expenseDonut.length > 0 ? (
              <>
                <CategoryDonut
                  slices={expenseDonut}
                  centerTitle={t('analytics.expenses')}
                  centerValue={formatMoney(summary.outcome, currency, language)}
                  selectedKey={selectedCategory}
                  onSelect={(key) => setSelectedCategory((current) => (current === key ? null : key))}
                />

                {limitSlice ? (
                  limitSlice.limit !== null ? (
                    <View style={styles.limitBlock}>
                      <Text style={styles.limitBlockTitle}>{t('analytics.limitTitle')}</Text>
                      <LimitRing
                        spent={limitSlice.slice.value}
                        limit={limitSlice.limit}
                        label={limitSlice.slice.label}
                        color={limitSlice.slice.color}
                        currency={currency}
                        language={language}
                      />
                    </View>
                  ) : (
                    <Text style={styles.empty}>{t('analytics.noLimitHint')}</Text>
                  )
                ) : null}
              </>
            ) : (
              <Text style={styles.empty}>{t('analytics.noExpenses')}</Text>
            )}
          </ChartCard>

          {/* Доходы и расходы по месяцам — один график вместо двух карточек */}
          <ChartCard
            title={t('analytics.incomeAndExpensesByMonth')}
            subtitle={t('analytics.barsHint')}>
            <MonthBars
              points={monthlyChart}
              focusKey={isoDate(selectedMonth)}
              selectedKey={selectedBarMonth}
              onSelect={(key) =>
                setSelectedBarMonth((current) => (current === key ? null : key))
              }
              incomeLabel={t('analytics.income')}
              expenseLabel={t('analytics.expenses')}
              currency={currency}
              language={language}
              emptyLabel={t('analytics.dynamicsEmpty')}
            />
          </ChartCard>

          {/* Сравнение месяцев — текстом */}
          <ChartCard title={t('analytics.comparison')}>
            {comparison.changePercent === null ? (
              <Text style={styles.empty}>
                {t('analytics.comparisonEmpty', { month: comparison.previousMonth })}
              </Text>
            ) : (
              <Text style={styles.comparisonText}>
                {t('analytics.comparisonBefore', { month: comparison.currentMonth })}
                <Text
                  style={[
                    styles.comparisonAccent,
                    { color: comparison.changePercent > 0 ? design.red : design.green },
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
          </ChartCard>

          {/* Средний чек: сетка «чеков» 3×3 */}
          <ChartCard title={t('analytics.average')}>
            <CheckGrid
              items={averageBars}
              countLabel={(count) => t('analytics.averageCount', { count })}
              emptyLabel={t('analytics.averageEmpty')}
              showAllLabel={(count) => t('analytics.showAllChecks', { count })}
              collapseLabel={t('analytics.collapseChecks')}
              language={language}
            />
          </ChartCard>

          {/* Календарь списаний — как было */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{t('analytics.calendar')}</Text>

              <View style={styles.calendarPager}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('calendar.prev')}
                  onPress={() => setCalendarMonth((current) => shiftMonth(current, -1))}
                  hitSlop={8}
                  style={({ pressed }) => [styles.pagerButton, pressed && styles.pressed]}>
                  <Text style={styles.pagerText}>‹</Text>
                </Pressable>

                <Text style={styles.pagerLabel}>{formatMonthTitle(calendarMonth, language)}</Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('calendar.next')}
                  onPress={() => setCalendarMonth((current) => shiftMonth(current, 1))}
                  hitSlop={8}
                  style={({ pressed }) => [styles.pagerButton, pressed && styles.pressed]}>
                  <Text style={styles.pagerText}>›</Text>
                </Pressable>
              </View>
            </View>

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
          </View>

          {/* Экспорт отчёта — как было */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('analytics.export')}</Text>
            <Pressable
              accessibilityRole="button"
              disabled={monthExpenses.length === 0}
              onPress={handleExport}
              style={({ pressed }) => [
                styles.exportButton,
                monthExpenses.length === 0 && styles.exportButtonDisabled,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.exportButtonText}>{t('analytics.shareCsv')}</Text>
            </Pressable>
          </View>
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
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 108,
    gap: 12,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 30,
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 54,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: design.card,
  },
  pillArrow: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  pillArrowDisabled: {
    opacity: 0.4,
  },
  pillArrowText: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 20,
    lineHeight: 22,
  },
  pillLabel: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
  pressed: {
    opacity: 0.8,
  },
  card: {
    backgroundColor: design.surface,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 8,
    ...cardShadow,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  cardHint: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  bigValue: {
    color: design.card,
    fontFamily: fonts.bold,
    fontSize: 28,
  },
  empty: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  limitBlock: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: design.border,
    gap: 8,
  },
  limitBlockTitle: {
    color: design.muted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  comparisonText: {
    color: design.ink,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  comparisonAccent: {
    fontFamily: fonts.semibold,
  },
  calendarPager: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pagerButton: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.tile,
  },
  pagerText: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 17,
  },
  pagerLabel: {
    color: design.muted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  exportButton: {
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.card,
  },
  exportButtonDisabled: {
    opacity: 0.5,
  },
  exportButtonText: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
});
