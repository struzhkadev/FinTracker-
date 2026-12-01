import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import Svg, { Circle } from 'react-native-svg';

import { BackButton } from '@/components/back-button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { StateScreen } from '@/components/state-screen';
import { subscribeToExpenses } from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';
import { datesAfterResume } from '@/features/subscriptions/charges';
import { StatusDot } from '@/features/subscriptions/components/icons';
import { ServiceBadge } from '@/features/subscriptions/components/service-badge';
import { daysBetween, remainingShare, statusOf } from '@/features/subscriptions/logic';
import {
  deleteSubscription,
  subscribeToSubscriptions,
  updateSubscription,
  type SubscriptionPatch,
} from '@/features/subscriptions/repository';
import type { ReminderDays, Subscription, SubscriptionStatus } from '@/features/subscriptions/types';
import { subscribeToUserProfile } from '@/features/user/user-document';
import { useTranslation, type TranslationKey } from '@/i18n';
import { toUserMessage } from '@/lib/errors';
import { formatDays, formatFullDate, formatMoney } from '@/lib/format';
import { goBackOrHome } from '@/lib/navigation';
import { useAuthStore } from '@/store/auth-store';
import { reportSyncError } from '@/store/sync-error-store';
import { design, softShadow } from '@/theme/design';
import { fonts } from '@/theme/fonts';

function SmoothProgressRing({
  value,
  size = 92,
  strokeWidth = 11,
  children,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  children?: React.ReactNode;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, value));
  const strokeDashoffset = circumference * (1 - clamped);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={design.ringTrack}
          strokeWidth={strokeWidth}
          fill={design.ringFill}
          strokeLinecap="round"
        />

        <Circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={design.card}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          rotation={-90}
          origin={`${cx}, ${cy}`}
        />
      </Svg>

      {children}
    </View>
  );
}

const STATUS_LABELS: Record<SubscriptionStatus, TranslationKey> = {
  active: 'subscriptions.status.active',
  soon: 'subscriptions.status.soon',
  paused: 'subscriptions.paused',
  cancelled: 'subscriptions.status.cancelled',
  expired: 'subscriptions.status.expired',
};

const STATUS_COLORS: Record<SubscriptionStatus, string> = {
  active: design.green,
  soon: design.warning,
  paused: design.stripeIdle,
  expired: design.red,
  cancelled: design.stripeIdle,
};

const REMINDER_OPTIONS: readonly { value: ReminderDays; labelKey: TranslationKey }[] = [
  { value: 1, labelKey: 'subscriptions.reminder.1' },
  { value: 3, labelKey: 'subscriptions.reminder.3' },
];

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly { value: T; labelKey: TranslationKey }[];
  onChange: (next: T) => void;
}) {
  const { t } = useTranslation();

  return (
    <View style={styles.segmented}>
      {options.map((option) => {
        const isActive = option.value === value;

        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, isActive && styles.segmentActive]}>
            <Text style={[styles.segmentLabel, isActive && styles.segmentLabelActive]}>
              {t(option.labelKey)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function SubscriptionProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, language } = useTranslation();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [payments, setPayments] = useState<Expense[]>([]);
  const [currency, setCurrency] = useState('BYN');
  const [loadedUid, setLoadedUid] = useState<string | null>(null);
  const [showAllPayments, setShowAllPayments] = useState(false);
  const [pendingAction, setPendingAction] = useState<'cancel' | 'delete' | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!uid || !id) return;

    const unsubProfile = subscribeToUserProfile(uid, (snapshot) => {
      setCurrency(snapshot.profile?.currency ?? 'BYN');
    });

    const unsubSubscriptions = subscribeToSubscriptions(
      uid,
      (items) => {
        setSubscriptions(items);
        setNow(new Date());
        setLoadedUid(uid);
      },
      () => setLoadedUid(uid),
    );

    const unsubExpenses = subscribeToExpenses(uid, setPayments);

    return () => {
      unsubProfile();
      unsubSubscriptions();
      unsubExpenses();
    };
  }, [uid, id]);

  const isLoaded = !uid || !id || loadedUid === uid;

  const subscription = useMemo(
    () => subscriptions.find((item) => item.id === id) ?? null,
    [subscriptions, id],
  );

  const subscriptionPayments = useMemo(() => {
    if (!id) return [];
    return payments
      .filter((payment) => payment.subscriptionId === id)
      .sort((a, b) => b.spentAt.getTime() - a.spentAt.getTime());
  }, [payments, id]);

  function reportFailure(cause: unknown, action: string) {
    const title = t('subscriptions.failed', { action });
    reportSyncError(toUserMessage(cause, title), title);
  }

  async function patch(changes: SubscriptionPatch, action: string) {
    if (!uid || !subscription) return;
    try {
      await updateSubscription(uid, subscription.id, changes);
    } catch (cause) {
      reportFailure(cause, action);
    }
  }

  if (!id) {
    return (
      <StateScreen
        message={t('subscriptions.loadError')}
        onBack={() => goBackOrHome(router)}
      />
    );
  }

  if (!isLoaded) {
    return (
      <SafeAreaView style={styles.flex} edges={['top']}>
        <View style={styles.header}>
          <BackButton onPress={() => goBackOrHome(router)} label={t('common.backA11y')} />
        </View>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={design.card} />
        </View>
      </SafeAreaView>
    );
  }

  if (!subscription) {
    return (
      <StateScreen
        message={t('subscriptions.loadError')}
        onBack={() => goBackOrHome(router)}
      />
    );
  }

  const status = statusOf(subscription, now);
  const daysLeft = Math.max(0, daysBetween(now, subscription.endsAt));
  const share = remainingShare(subscription, now);
  const percent = Math.round(share * 100);

  const priceLabel =
    subscription.period === 'month' ? t('subscriptions.perMonth') : t('subscriptions.perYear');

  const visiblePayments = showAllPayments
    ? subscriptionPayments
    : subscriptionPayments.slice(0, 3);

  return (
    <SafeAreaView style={styles.flex} edges={['top']}>
      <View style={styles.header}>
        <BackButton onPress={() => goBackOrHome(router)} label={t('common.backA11y')} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.mainCard}>
          <View style={styles.serviceHeader}>
            <ServiceBadge subscription={subscription} size={54} />
            <View style={styles.serviceInfo}>
              <Text style={styles.serviceName} numberOfLines={1}>
                {subscription.name}
              </Text>
              <View style={styles.statusRow}>
                <StatusDot
                  size={9}
                  color={subscription.isPaused ? design.stripeIdle : STATUS_COLORS[status]}
                />
                <Text
                  style={[
                    styles.statusText,
                    {
                      color: subscription.isPaused ? design.stripeIdle : STATUS_COLORS[status],
                    },
                  ]}>
                  {subscription.isPaused ? t('subscriptions.paused') : t(STATUS_LABELS[status])}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.deadlineRow}>
            <View style={styles.deadlineContainer}>
              <Text style={styles.deadlineCaption}>
                {t('subscriptions.daysLeftLabel')}
              </Text>
              <Text style={styles.daysValue}>
                {daysLeft > 0 ? formatDays(daysLeft, language) : t('subscriptions.expiredShort')}
              </Text>
              <Text style={styles.deadlineDate}>
                {t('subscriptions.until', {
                  date: formatFullDate(subscription.endsAt, language),
                })}
              </Text>
            </View>

            <View style={styles.ringWrapper}>
              <SmoothProgressRing value={share} size={92} strokeWidth={12}>
                <Text style={styles.ringPercent}>{percent}%</Text>
              </SmoothProgressRing>
            </View>
          </View>

          <View style={styles.historySection}>
            <View style={styles.historyHeader}>
              <Text style={styles.sectionHeading}>{t('subscriptions.history')}</Text>
              {subscriptionPayments.length > 3 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setShowAllPayments((prev) => !prev)}
                  style={({ pressed }) => [styles.allButton, pressed && styles.pressed]}>
                  <Text style={styles.allButtonText}>
                    {showAllPayments ? t('common.close') : `${t('subscriptions.all')} >`}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.paymentsListCard}>
              {visiblePayments.length > 0 ? (
                visiblePayments.map((payment, index) => (
                  <View key={payment.id}>
                    {index > 0 ? <View style={styles.innerDivider} /> : null}
                    <View style={styles.paymentRow}>
                      <View style={styles.calendarIconContainer}>
                        <Feather name="calendar" size={18} color={design.textMuted} />
                      </View>
                      <Text style={styles.paymentDate} numberOfLines={1}>
                        {formatFullDate(payment.spentAt, language)}
                      </Text>
                      <Text style={styles.paymentAmount} numberOfLines={1}>
                        {formatMoney(payment.amount, currency, language)}
                      </Text>
                    </View>
                  </View>
                ))
              ) : (
                <View style={styles.emptyPayments}>
                  <Text style={styles.emptyPaymentsText}>
                    {t('subscriptions.historyEmpty')}
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <View style={styles.detailLeft}>
                <View style={styles.detailIconBox}>
                  <Feather name="dollar-sign" size={17} color={design.ink} />
                </View>
                <Text style={styles.detailLabel}>{t('subscriptions.cost')}</Text>
              </View>
              <Text>
                <Text style={styles.detailValueBold}>
                  {formatMoney(subscription.price, currency, language)}
                </Text>
                <Text style={styles.detailValueMuted}>{` ${priceLabel}`}</Text>
              </Text>
            </View>

            {!subscription.isCancelled && !subscription.isPaused ? (
              <>
                <View style={styles.innerDivider} />
                <View style={styles.detailRow}>
                  <View style={styles.detailLeft}>
                    <View style={styles.detailIconBox}>
                      <Feather name="calendar" size={17} color={design.textMuted} />
                    </View>
                    <Text style={styles.detailLabel}>{t('subscriptions.nextPayment')}</Text>
                  </View>
                  <Text style={styles.detailValueMuted}>
                    {formatFullDate(subscription.nextPaymentAt, language)}
                  </Text>
                </View>
              </>
            ) : null}

          </View>

          <Text style={styles.sectionTitle}>{t('subscriptions.reminder')}</Text>
          <Segmented
            value={subscription.reminderDays}
            options={REMINDER_OPTIONS}
            onChange={(days) =>
              void patch({ reminderDays: days }, t('subscriptions.action.reminder'))
            }
          />

          <Pressable
            accessibilityRole="button"
            onPress={() => setPendingAction(subscription.isCancelled ? 'delete' : 'cancel')}
            style={({ pressed }) => [
              styles.manageButton,
              pressed && styles.manageButtonPressed,
            ]}>
            <Text style={styles.manageButtonText}>
              {subscription.isCancelled
                ? t('subscriptions.delete')
                : t('subscriptions.cancelSubscription')}
            </Text>
          </Pressable>

          {!subscription.isCancelled ? (
            subscription.canPause ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (!subscription.isPaused) {
                    void patch({ isPaused: true }, t('subscriptions.action.pause'));
                    return;
                  }
                  const dates = datesAfterResume(subscription, new Date());
                  const trialEnded =
                    subscription.isTrial && subscription.endsAt.getTime() <= Date.now();
                  void patch(
                    { isPaused: false, ...(dates ?? {}), ...(trialEnded ? { isTrial: false } : {}) },
                    t('subscriptions.action.resume'),
                  );
                }}
                style={({ pressed }) => [styles.pauseButton, pressed && styles.manageButtonPressed]}>
                <Text style={styles.pauseButtonText}>
                  {subscription.isPaused ? t('subscriptions.resume') : t('subscriptions.pauseAction')}
                </Text>
              </Pressable>
            ) : (
              <Text style={styles.pauseHint}>{t('subscriptions.noPause')}</Text>
            )
          ) : null}
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={pendingAction !== null}
        title={
          pendingAction === 'delete'
            ? t('subscriptions.deleteTitle')
            : t('subscriptions.cancelTitle')
        }
        message={
          pendingAction === 'delete'
            ? t('subscriptions.deleteText', { name: subscription.name })
            : t('subscriptions.cancelDetailsText', {
                name: subscription.name,
                date: formatFullDate(subscription.endsAt, language),
              })
        }
        confirmLabel={
          pendingAction === 'delete'
            ? t('subscriptions.deleteConfirm')
            : t('subscriptions.cancelConfirm')
        }
        cancelLabel={t('subscriptions.keep')}
        destructive
        onConfirm={() => {
          const action = pendingAction;
          setPendingAction(null);
          if (action === 'delete') {
            if (!uid) return;
            void deleteSubscription(uid, subscription.id).catch((cause: unknown) =>
              reportFailure(cause, t('subscriptions.action.delete')),
            );
            goBackOrHome(router);
          } else if (action === 'cancel') {
            void patch(
              { isCancelled: true, isPaused: false },
              t('subscriptions.action.cancel'),
            );
          }
        }}
        onCancel={() => setPendingAction(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 14,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 108,
  },
  mainCard: {
    backgroundColor: design.surface,
    borderRadius: 24,
    padding: 20,
    ...softShadow,
  },
  serviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  serviceInfo: {
    flex: 1,
    gap: 4,
  },
  serviceName: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 20,
    letterSpacing: -0.3,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusText: {
    color: design.green,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 8,
  },
  deadlineContainer: {
    flex: 1,
    gap: 3,
  },
  deadlineCaption: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  daysValue: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  deadlineDate: {
    color: design.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    marginTop: 2,
  },
  ringWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  ringPercent: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 15,
    letterSpacing: -0.3,
  },
  historySection: {
    marginTop: 20,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionHeading: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  allButton: {
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  allButtonText: {
    color: design.accent,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  paymentsListCard: {
    backgroundColor: design.tile,
    borderRadius: 16,
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  calendarIconContainer: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentDate: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  paymentAmount: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  emptyPayments: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  emptyPaymentsText: {
    color: design.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  detailsCard: {
    backgroundColor: design.tile,
    borderRadius: 16,
    paddingVertical: 4,
    paddingHorizontal: 14,
    marginTop: 14,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    gap: 8,
  },
  detailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailIconBox: {
    width: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailLabel: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  detailValueBold: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  detailValueMuted: {
    color: design.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  innerDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: design.borderSubtle,
  },
  manageButton: {
    marginTop: 18,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: design.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageButtonPressed: {
    opacity: 0.75,
  },
  manageButtonText: {
    color: design.surface,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  pauseButton: {
    marginTop: 10,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: design.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pauseButtonText: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  pauseHint: {
    marginTop: 10,
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    textAlign: 'center',
  },
  sectionTitle: {
    marginTop: 18,
    marginBottom: 8,
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  segmented: {
    flexDirection: 'row',
    gap: 8,
  },
  segment: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: design.surface,
    borderWidth: 1,
    borderColor: design.border,
  },
  segmentActive: {
    backgroundColor: design.card,
    borderColor: design.card,
  },
  segmentLabel: {
    color: design.card,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  segmentLabelActive: {
    color: design.surface,
    fontFamily: fonts.semibold,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
