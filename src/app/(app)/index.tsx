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

import { MessageDialog } from '@/components/message-dialog';
import { upcomingCharges } from '@/features/analytics/logic';
import { liveBalance } from '@/features/balance/logic';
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
import { daysBetween, sortSubscriptions } from '@/features/subscriptions/logic';
import { subscribeToSubscriptions } from '@/features/subscriptions/repository';
import type { Subscription } from '@/features/subscriptions/types';
import {
  ensureUserDocument,
  subscribeToUserProfile,
  type UserProfile,
} from '@/features/user/user-document';
import { translateNow, useTranslation } from '@/i18n';
import { endOfMonth } from '@/lib/date';
import { toUserMessage } from '@/lib/errors';
import { formatDays, formatMoney, toCents } from '@/lib/format';
import { useAuthStore } from '@/store/auth-store';
import { reportSyncError } from '@/store/sync-error-store';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

const UPCOMING_LIMIT = 5;
const GOALS_LIMIT = 3;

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
    if (!uid) return;
    const currentUser = useAuthStore.getState().user;

    const unsubscribe = subscribeToUserProfile(
      uid,
      (snapshot) => {
        setProfile(snapshot.profile);
        setHasLoadedProfile(true);
      },
      (error: unknown) => {
        setHasLoadedProfile(true);
        reportSyncError(toUserMessage(error, translateNow('home.profileFailed')));
      },
    );

    if (currentUser && currentUser.uid === uid) {
      void ensureUserDocument(currentUser).catch(() => {});
    }

    return unsubscribe;
  }, [uid]);

  useEffect(() => {
    if (!uid) return;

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

  const [now] = useState(() => new Date());

  const summary = useMemo(
    () =>
      buildMonthSummary({
        incomes,
        expenses,
        plannedIncome: monthlyIncome,
        month: now,
      }),
    [incomes, expenses, monthlyIncome, now],
  );

  const currentBalance = useMemo(
    () => liveBalance(profile?.currentBalance ?? null, expenses, incomes),
    [profile, expenses, incomes],
  );

  const goalsSaved = useMemo(
    () => goals.reduce((sum, item) => sum + (item.currency === currency ? item.savedAmount : 0), 0),
    [goals, currency],
  );

  const upcomingThisMonth = useMemo(
    () => upcomingCharges(subscriptions, now, endOfMonth(now)).total,
    [subscriptions, now],
  );

  const available = toCents(currentBalance - goalsSaved - upcomingThisMonth);

  const upcomingPayments = useMemo(
    () =>
      sortSubscriptions(subscriptions.filter((item) => !item.isCancelled && !item.isPaused))
        .slice(0, UPCOMING_LIMIT)
        .map((item) => ({
          id: item.id,
          name: item.name,
          amount: item.price,
          color: item.color || design.card,
        })),
    [subscriptions],
  );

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

  const recentGoals = useMemo(
    () =>
      goals.slice(0, GOALS_LIMIT).map((item) => ({
        id: item.id,
        title: item.title,
        progress: item.targetAmount > 0 ? item.savedAmount / item.targetAmount : 0,
      })),
    [goals],
  );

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
            onCalculator={() => setIsCalculatorOpen(true)}
            onGoals={() => router.push('/goals')}
          />

          {upcomingPayments.length > 0 ? (
            <View style={styles.section}>
              <SectionHeading
                title={t('home.upcoming')}
                actionLabel={t('home.upcomingAll')}
                onAction={() => router.replace('/subscriptions')}
              />

              <UpcomingPayments
                items={upcomingPayments}
                currency={currency}
                language={language}
                onPress={() => router.replace('/subscriptions')}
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
    ...cardShadow,
  },
  pressed: {
    opacity: 0.7,
  },
  section: {
    gap: 12,
  },
});
