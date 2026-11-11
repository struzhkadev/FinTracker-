import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { liveBalance } from '@/features/balance/logic';
import { MessageDialog } from '@/components/message-dialog';
import { subscribeToExpenses } from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';
import { subscribeToGoals } from '@/features/finance/collections';
import type { Goal } from '@/features/finance/model';
import { CalculatorSheet } from '@/features/home/components/calculator-sheet';
import { FreeMoneySheet } from '@/features/home/components/free-money-sheet';
import { HomeHero } from '@/features/home/components/home-hero';
import { QuickActions } from '@/features/home/components/quick-actions';
import { RecentGoals } from '@/features/home/components/recent-goals';
import { RemindersCard } from '@/features/home/components/reminders-card';
import { SectionHeading } from '@/features/home/components/section-heading';
import { UpcomingPayments } from '@/features/home/components/upcoming-payments';
import { subscribeToIncomes } from '@/features/incomes/repository';
import type { Income } from '@/features/incomes/types';
import { buildMonthSummary } from '@/features/money/logic';
import { upcomingCharges } from '@/features/analytics/logic';
import { daysBetween, sortSubscriptions } from '@/features/subscriptions/logic';
import { subscribeToSubscriptions } from '@/features/subscriptions/repository';
import type { Subscription } from '@/features/subscriptions/types';
import {
  ensureUserDocument,
  subscribeToUserProfile,
  type UserProfile,
} from '@/features/user/user-document';
import { useTranslation } from '@/i18n';
import { toUserMessage } from '@/lib/errors';
import { formatDays, formatMoney, toCents } from '@/lib/format';
import { useAuthStore } from '@/store/auth-store';
import { reportSyncError } from '@/store/sync-error-store';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

/** Сколько строк показываем в «Ближайших платежах» и «Последних целях». */
const UPCOMING_LIMIT = 5;
const GOALS_LIMIT = 3;

/**
 * Главный экран по макету: сводка месяца, четыре быстрых действия, ближайшие
 * платежи, напоминания и последние цели.
 *
 * Цифры берутся из тех же модулей, что на Балансе и в аналитике
 * (`@/features/money`, `@/features/balance`), поэтому «доступно» и «расходы за
 * месяц» совпадают на всех экранах. Расшифровка свободной суммы открывается по
 * нажатию на карточку — там видно, из чего она сложилась.
 */
export default function HomeScreen() {
  const router = useRouter();
  const { t, language } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const uid = user?.uid ?? null;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [hasLoadedProfile, setHasLoadedProfile] = useState(false);
  const [isFreeSheetOpen, setIsFreeSheetOpen] = useState(false);
  const [isLimitsInfoOpen, setIsLimitsInfoOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);

  const [goals, setGoals] = useState<Goal[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);

  useEffect(() => {
    if (!user) return;
    const currentUser = user;

    // Подписку на профиль запускаем сразу: Firestore отдаёт локальный кэш
    // мгновенно, поэтому главная не должна ждать сервер.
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

    // Документ создаём параллельно и показ не блокируем.
    void ensureUserDocument(currentUser).catch(() => {
      // Нет сети на первом входе — это не повод не показывать экран.
    });

    return unsubscribe;
  }, [user, t]);

  useEffect(() => {
    if (!uid) return;

    // Всё это живёт, пока открыт экран. Firestore отдаёт данные из локального
    // кэша, поэтому офлайн они тоже появятся.
    const unsubscribers = [
      subscribeToGoals(uid, setGoals),
      subscribeToSubscriptions(uid, setSubscriptions),
      subscribeToExpenses(uid, setExpenses),
      subscribeToIncomes(uid, setIncomes),
    ];

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [uid]);

  const currency = profile?.currency ?? 'BYN';
  const monthlyIncome = profile?.monthlyIncome ?? null;

  // «Сегодня» фиксируем на момент открытия экрана: границы месяца и подписи
  // «через 12 дней» не должны пересчитываться на каждом рендере.
  const [now] = useState(() => new Date());

  // Единый расчёт месяца — тот же модуль, что на Балансе и в аналитике.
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

  // Отложенное в целях — деньги уже распределённые, поэтому из свободных их
  // вычитаем. Считаем только цели в валюте профиля: разные валюты не сложить.
  const goalsSaved = useMemo(
    () => goals.reduce((sum, item) => sum + (item.currency === currency ? item.savedAmount : 0), 0),
    [goals, currency],
  );

  // Сколько ещё спишут до конца месяца: это тоже занятые деньги.
  // Пробные подписки считаем по полной цене — в конце срока деньги спишут,
  // и «доступно» не должно выглядеть больше, чем есть.
  const upcomingThisMonth = useMemo(
    () =>
      upcomingCharges(
        subscriptions,
        now,
        new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59),
      ).total,
    [subscriptions, now],
  );

  // «Доступно» — сколько можно тратить, не трогая отложенное и помня о том, что
  // ещё спишут до конца месяца. Округляем до копеек: 0,30 − 0,10 − 0,20 давало
  // −5.5e−17 и на экране «−0,00 BYN».
  const available = toCents(currentBalance - goalsSaved - upcomingThisMonth);

  // Ближайшие платежи: отменённые и приостановленные не показываем — по ним
  // платить нечего.
  const upcomingPayments = useMemo(
    () =>
      sortSubscriptions(subscriptions.filter((item) => !item.isCancelled && !item.isPaused))
        .slice(0, UPCOMING_LIMIT)
        .map((item) => ({
          id: item.id,
          name: item.name,
          // Пробный период тоже показываем с ценой: в конце срока деньги спишут,
          // и «0,00» вводило в заблуждение (в аналитике та же цена).
          amount: item.price,
          color: item.color || design.card,
        })),
    [subscriptions],
  );

  /**
   * Напоминание: ближайшее списание, если оно есть, иначе текст из макета.
   *
   * Отдельной коллекции напоминаний нет — их планирует
   * `useNotificationScheduler` по датам подписок, поэтому показываем то же
   * ближайшее списание.
   */
  const reminder = useMemo(() => {
    const next = upcomingPayments[0];
    const subscription = next ? subscriptions.find((item) => item.id === next.id) : undefined;

    if (!next || !subscription) {
      return {
        title: t('home.reminders.emptyTitle'),
        text: t('home.reminders.emptyText'),
      };
    }

    const days = daysBetween(now, subscription.nextPaymentAt);
    const when =
      days <= 0
        ? t('date.today')
        : days === 1
          ? t('home.tomorrow')
          : t('home.inDays', { days: formatDays(days, language) });

    return {
      title: t('home.reminders.soonTitle'),
      text: t('home.reminders.soonText', {
        name: next.name,
        amount: formatMoney(next.amount, currency, language),
        when,
      }),
    };
  }, [upcomingPayments, subscriptions, now, currency, language, t]);

  // «Последние цели»: кольцо прогресса в процентах от суммы цели.
  const recentGoals = useMemo(
    () =>
      goals.slice(0, GOALS_LIMIT).map((item) => ({
        id: item.id,
        title: item.title,
        progress: item.targetAmount > 0 ? item.savedAmount / item.targetAmount : 0,
      })),
    [goals],
  );

  // Пока не пришёл ни один снимок профиля, показывать нечего: иначе на секунду
  // мелькнёт дашборд, а поверх него появится онбординг.
  if (!hasLoadedProfile) {
    return (
      <SafeAreaView style={styles.flex} edges={['top']}>
        <View style={styles.loading}>
          <ActivityIndicator color={design.card} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <>
      <SafeAreaView style={styles.flex} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.title}>{t('tabs.home')}</Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.notifications')}
              onPress={() => router.push('/notifications')}
              style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
              <Feather name="bell" size={20} color={design.ink} />
            </Pressable>
          </View>

          <HomeHero
            available={available}
            income={summary.income}
            expenses={summary.spent}
            currency={currency}
            language={language}
            onPress={() => setIsFreeSheetOpen(true)}
            onExplain={() => setIsLimitsInfoOpen(true)}
          />

          <QuickActions
            onIncome={() => router.push('/add-income')}
            onExpense={() => router.push('/add-expense')}
            onBreakdown={() => setIsCalculatorOpen(true)}
            onGoals={() => router.push('/goals')}
          />

          {upcomingPayments.length > 0 ? (
            <View style={styles.section}>
              <SectionHeading
                title={t('home.upcoming')}
                actionLabel={t('home.upcomingAll')}
                onAction={() => router.push('/subscriptions')}
              />

              <UpcomingPayments
                items={upcomingPayments}
                currency={currency}
                language={language}
                onPress={() => router.push('/subscriptions')}
              />
            </View>
          ) : null}

          <View style={styles.section}>
            <SectionHeading title={t('home.reminders')} />
            <RemindersCard title={reminder.title} text={reminder.text} />
          </View>

          {recentGoals.length > 0 ? (
            <View style={styles.section}>
              <SectionHeading title={t('home.goalsRecent')} />
              <RecentGoals items={recentGoals} onPress={() => router.push('/goals')} />
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>

      {isCalculatorOpen ? <CalculatorSheet onClose={() => setIsCalculatorOpen(false)} /> : null}

      <FreeMoneySheet
        visible={isFreeSheetOpen}
        currency={currency}
        balance={currentBalance}
        goalsSaved={goalsSaved}
        upcoming={upcomingThisMonth}
        free={available}
        summary={summary}
        onClose={() => setIsFreeSheetOpen(false)}
      />

      {/* Пояснение «Лимиты на месяц» по значку «?» на карточке. */}
      <MessageDialog
        visible={isLimitsInfoOpen}
        title={t('home.availableInfoTitle')}
        message={t('home.availableInfoText')}
        onClose={() => setIsLimitsInfoOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 108,
    gap: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 30,
  },
  bell: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.surface,
    shadowColor: design.card,
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  pressed: {
    opacity: 0.7,
  },
  section: {
    gap: 12,
  },
});
