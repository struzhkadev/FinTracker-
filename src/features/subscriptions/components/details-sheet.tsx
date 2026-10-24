import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { presetLabel, useTranslation } from '@/i18n';
import { formatDays, formatFullDate, formatMoney } from '@/lib/format';
import type { Expense } from '@/features/expenses/types';

import { CATEGORY_LABELS, daysBetween, remainingShare, statusOf } from '../logic';
import { palette, radii, softShadow } from '../palette';
import type { TranslationKey } from '@/i18n';

import type { ReminderDays, Subscription, SubscriptionNote, SubscriptionStatus } from '../types';
import { CalendarOutlineIcon, CloseIcon, ProgressRing, StatusDot } from './icons';
import { ServiceBadge } from './service-badge';

const STATUS_LABELS: Record<SubscriptionStatus, TranslationKey> = {
  active: 'subscriptions.status.active',
  soon: 'subscriptions.status.soon',
  cancelled: 'subscriptions.status.cancelled',
  expired: 'subscriptions.status.expired',
};

const NOTE_OPTIONS: readonly { value: SubscriptionNote; labelKey: TranslationKey }[] = [
  { value: 'work', labelKey: 'subscriptions.note.work' },
  { value: 'personal', labelKey: 'subscriptions.note.personal' },
];

const REMINDER_OPTIONS: readonly { value: ReminderDays; labelKey: TranslationKey }[] = [
  { value: 1, labelKey: 'subscriptions.reminder.1' },
  { value: 3, labelKey: 'subscriptions.reminder.3' },
];

/** Сегментированный переключатель: заметка и срок напоминания. */
function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly { value: T; labelKey: TranslationKey }[];
  onChange: (value: T) => void;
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

/** Строка «подпись — значение» с иконкой: стоимость, дата списания. */
function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>{icon}</View>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

type DetailsSheetProps = {
  /** null — окно закрыто. */
  subscription: Subscription | null;
  /** Списания подписки из журнала расходов; свежие первыми. */
  payments: Expense[];
  currency: string;
  now: Date;
  onClose: () => void;
  onCancelSubscription: (id: string) => void;
  onDeleteSubscription: (id: string) => void;
  onTogglePause: (id: string) => void;
  onNoteChange: (id: string, note: SubscriptionNote) => void;
  onReminderChange: (id: string, days: ReminderDays) => void;
};

/** Детали подписки: срок, история платежей, напоминания, заметка, отмена и пауза. */
export function DetailsSheet({
  subscription,
  payments,
  currency,
  now,
  onClose,
  onCancelSubscription,
  onDeleteSubscription,
  onTogglePause,
  onNoteChange,
  onReminderChange,
}: DetailsSheetProps) {
  const { t, language } = useTranslation();
  const { height: windowHeight } = useWindowDimensions();
  /** Какой диалог подтверждения открыт: отмена или удаление. */
  const [pending, setPending] = useState<'cancel' | 'delete' | null>(null);

  if (!subscription) return null;

  const status = statusOf(subscription, now);
  const paidTotal = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const daysLeft = Math.max(0, daysBetween(now, subscription.endsAt));
  const share = remainingShare(subscription, now);
  const priceLabel =
    subscription.period === 'month' ? t('subscriptions.perMonth') : t('subscriptions.perYear');

  function confirmCancel() {
    setPending('cancel');
  }

  function confirmDelete() {
    setPending('delete');
  }

  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t('subscriptions.details.close')}
          onPress={onClose}
        />

        <View style={[styles.sheet, { maxHeight: windowHeight * 0.92 }]}>
          <View style={styles.handle} />

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <ServiceBadge subscription={subscription} size={56} />

              <View style={styles.headerText}>
                <Text style={styles.name} numberOfLines={1}>
                  {subscription.name}
                </Text>
                <Text style={styles.plan} numberOfLines={1}>
                  {t(CATEGORY_LABELS[subscription.category])}
                  {/* Тариф из каталога переводим по ключу: в документе лежит
                      канонический текст, а показывать его надо на языке экрана. */}
                  {subscription.plan
                    ? ` · ${presetLabel(subscription.planKey, subscription.plan, t)}`
                    : ''}
                </Text>

                <View style={styles.statusChip}>
                  <StatusDot
                    size={12}
                    color={subscription.isCancelled ? palette.textMuted : palette.success}
                  />
                  <Text style={styles.statusText}>
                    {subscription.isPaused ? t('subscriptions.paused') : t(STATUS_LABELS[status])}
                  </Text>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                onPress={onClose}
                style={styles.close}>
                <CloseIcon size={22} color={palette.textMuted} />
              </Pressable>
            </View>

            <View style={styles.progressCard}>
              <View style={styles.progressText}>
                <Text style={styles.progressLabel}>{t('subscriptions.daysLeftLabel')}</Text>
                <Text style={styles.progressValue}>
                  {daysLeft > 0 ? formatDays(daysLeft, language) : t('subscriptions.expiredShort')}
                </Text>
                <Text style={styles.progressDate}>{t('subscriptions.until', {
                  date: formatFullDate(subscription.endsAt, language),
                })}</Text>
              </View>

              <ProgressRing
                value={share}
                size={92}
                thickness={8}
                color={palette.success}
                trackColor={palette.card}>
                <Text style={styles.progressPercent}>{Math.round(share * 100)}%</Text>
              </ProgressRing>
            </View>

            <View style={styles.infoCard}>
              <InfoRow
                icon={<Text style={styles.infoGlyph}>₽</Text>}
                label={t('subscriptions.cost')}
                value={`${formatMoney(subscription.isTrial ? 0 : subscription.price, currency, language)} ${priceLabel}`}
              />
              <View style={styles.infoDivider} />
              <InfoRow
                icon={<CalendarOutlineIcon size={16} color={palette.accent} />}
                label={t('subscriptions.nextPayment')}
                value={formatFullDate(subscription.nextPaymentAt, language)}
              />
              <View style={styles.infoDivider} />
              <InfoRow
                icon={<Text style={styles.infoGlyph}>🏷</Text>}
                label={t('subscriptions.note')}
                value={t(subscription.note === 'work' ? 'subscriptions.note.work' : 'subscriptions.note.personal')}
              />
            </View>

            <Text style={styles.sectionTitle}>{t('subscriptions.history')}</Text>
            {payments.length === 0 ? (
              <Text style={styles.hint}>{t('subscriptions.historyEmpty')}</Text>
            ) : (
              <View style={styles.schedule}>
                {payments.map((payment) => (
                  <View key={payment.id} style={styles.scheduleRow}>
                    <CalendarOutlineIcon size={16} color={palette.textMuted} />
                    <Text style={styles.scheduleDate}>{formatFullDate(payment.spentAt, language)}</Text>
                    <Text style={styles.scheduleAmount}>
                      {formatMoney(payment.amount, currency, language)}
                    </Text>
                  </View>
                ))}

                <Text style={styles.hint}>
                  {t('subscriptions.paidTotal', {
                    total: formatMoney(paidTotal, currency, language),
                  })}
                  {subscription.isCancelled
                    ? t('subscriptions.accessUntil', {
                        date: formatFullDate(subscription.endsAt, language),
                      })
                    : ''}
                </Text>
              </View>
            )}

            <Text style={styles.sectionTitle}>{t('subscriptions.note')}</Text>
            <Segmented
              value={subscription.note}
              options={NOTE_OPTIONS}
              onChange={(note) => onNoteChange(subscription.id, note)}
            />

            <Text style={styles.sectionTitle}>{t('subscriptions.reminder')}</Text>
            <Segmented
              value={subscription.reminderDays}
              options={REMINDER_OPTIONS}
              onChange={(days) => onReminderChange(subscription.id, days)}
            />

            <Text style={styles.sectionTitle}>{t('subscriptions.cancelSection')}</Text>
            <Text style={styles.hint}>{t('subscriptions.cancelHint', { name: subscription.name })}</Text>

            <Pressable
              accessibilityRole="button"
              onPress={confirmCancel}
              disabled={subscription.isCancelled}
              style={({ pressed }) => [
                styles.dangerButton,
                subscription.isCancelled && styles.buttonDisabled,
                pressed && styles.buttonPressed,
              ]}>
              <Text style={styles.dangerLabel}>
                {subscription.isCancelled
                  ? t('subscriptions.alreadyCancelled')
                  : t('subscriptions.cancelSubscription')}
              </Text>
            </Pressable>

            {subscription.canPause ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => onTogglePause(subscription.id)}
                style={({ pressed }) => [styles.outlineButton, pressed && styles.buttonPressed]}>
                <Text style={styles.outlineLabel}>
                  {subscription.isPaused ? t('subscriptions.resume') : t('subscriptions.paused')}
                </Text>
              </Pressable>
            ) : (
              <Text style={styles.hintSmall}>{t('subscriptions.noPause')}</Text>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={confirmDelete}
              style={({ pressed }) => [styles.deleteButton, pressed && styles.buttonPressed]}>
              <Text style={styles.deleteLabel}>{t('subscriptions.delete')}</Text>
            </Pressable>
          </ScrollView>
        </View>

        <ConfirmDialog
          visible={pending !== null}
          title={
            pending === 'delete'
              ? t('subscriptions.deleteTitle')
              : t('subscriptions.cancelTitle')
          }
          message={
            pending === 'delete'
              ? t('subscriptions.deleteText', { name: subscription.name })
              : t('subscriptions.cancelDetailsText', {
                  name: subscription.name,
                  date: formatFullDate(subscription.endsAt, language),
                })
          }
          confirmLabel={
            pending === 'delete'
              ? t('subscriptions.deleteConfirm')
              : t('subscriptions.cancelConfirm')
          }
          cancelLabel={t('subscriptions.keep')}
          destructive
          onConfirm={() => {
            const action = pending;
            setPending(null);
            if (action === 'delete') onDeleteSubscription(subscription.id);
            else if (action === 'cancel') onCancelSubscription(subscription.id);
          }}
          onCancel={() => setPending(null)}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: palette.background,
    ...softShadow,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginTop: 10,
    backgroundColor: palette.border,
  },
  content: {
    padding: 18,
    paddingBottom: 28,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  name: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '700',
  },
  plan: {
    color: palette.textMuted,
    fontSize: 13,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radii.chip,
    backgroundColor: palette.successSoft,
  },
  statusText: {
    color: palette.success,
    fontSize: 12,
    fontWeight: '600',
  },
  close: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: palette.card,
  },
  progressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 12,
    padding: 16,
    borderRadius: radii.card,
    backgroundColor: palette.accentSoft,
  },
  progressText: {
    flex: 1,
    gap: 2,
  },
  progressLabel: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '600',
  },
  progressValue: {
    color: '#1E3A8A',
    fontSize: 30,
    fontWeight: '700',
  },
  progressDate: {
    color: palette.textMuted,
    fontSize: 12,
  },
  progressPercent: {
    color: '#1E3A8A',
    fontSize: 16,
    fontWeight: '700',
  },
  infoCard: {
    marginTop: 12,
    borderRadius: radii.card,
    backgroundColor: palette.card,
    paddingHorizontal: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.accentSofter,
  },
  infoGlyph: {
    color: palette.accent,
    fontSize: 16,
    fontWeight: '700',
  },
  infoLabel: {
    flex: 1,
    color: palette.textMuted,
    fontSize: 13,
  },
  infoValue: {
    flexShrink: 1,
    color: palette.text,
    fontSize: 14,
    fontWeight: '600',
  },
  infoDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.border,
  },
  sectionTitle: {
    marginTop: 16,
    color: palette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  schedule: {
    borderRadius: radii.card,
    backgroundColor: palette.card,
    paddingHorizontal: 14,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  scheduleDate: {
    flex: 1,
    color: palette.textMuted,
    fontSize: 13,
  },
  scheduleAmount: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  segmented: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: radii.button,
    backgroundColor: palette.neutralSoft,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: radii.button - 2,
  },
  segmentActive: {
    backgroundColor: palette.card,
    ...softShadow,
  },
  segmentLabel: {
    color: palette.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  segmentLabelActive: {
    color: palette.accent,
    fontWeight: '600',
  },
  hint: {
    color: palette.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  hintSmall: {
    marginTop: 8,
    color: palette.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  dangerButton: {
    marginTop: 14,
    paddingVertical: 15,
    borderRadius: radii.button,
    alignItems: 'center',
    backgroundColor: palette.danger,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  dangerLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  outlineButton: {
    marginTop: 10,
    paddingVertical: 15,
    borderRadius: radii.button,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: palette.accent,
    backgroundColor: 'transparent',
  },
  outlineLabel: {
    color: palette.accent,
    fontSize: 15,
    fontWeight: '600',
  },
  deleteButton: {
    marginTop: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  deleteLabel: {
    color: palette.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
});
