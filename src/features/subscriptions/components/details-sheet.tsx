import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { formatFullDate, formatMoney } from '@/lib/format';

import { CATEGORY_LABELS, daysBetween, remainingShare, statusOf } from '../logic';
import { palette, radii, softShadow } from '../palette';
import type { ReminderDays, Subscription, SubscriptionNote, SubscriptionStatus } from '../types';
import { CalendarOutlineIcon, CloseIcon, ProgressRing, StatusDot } from './icons';
import { ServiceBadge } from './service-badge';

const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  active: 'Активна',
  soon: 'Скоро списание',
  cancelled: 'Отменена',
  expired: 'Истекла — продлите или отмените',
};

const NOTE_OPTIONS: readonly { value: SubscriptionNote; label: string }[] = [
  { value: 'work', label: 'Работа' },
  { value: 'personal', label: 'Личное' },
];

const REMINDER_OPTIONS: readonly { value: ReminderDays; label: string }[] = [
  { value: 1, label: 'За 1 день' },
  { value: 3, label: 'За 3 дня' },
];

/** Насколько вперёд показываем платежи. */
const SCHEDULE_HORIZON_MONTHS = 6;

/**
 * График платежей за полгода.
 *
 * Шаг равен периоду подписки: месячная даёт 6 строк, годовая — одну, потому что
 * второй платёж выходит за горизонт в полгода. Врать «шестью строками» для
 * годовой подписки нельзя — суммы были бы выдуманными.
 */
function paymentSchedule(subscription: Subscription): { date: Date; amount: number }[] {
  const step = subscription.period === 'month' ? 1 : 12;
  const rows: { date: Date; amount: number }[] = [];

  for (let offset = 0; offset < SCHEDULE_HORIZON_MONTHS; offset += step) {
    const date = new Date(subscription.nextPaymentAt);
    date.setMonth(date.getMonth() + offset);
    rows.push({ date, amount: subscription.price });
  }

  return rows;
}

/** Сегментированный переключатель: заметка и срок напоминания. */
function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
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
              {option.label}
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
  currency: string;
  now: Date;
  onClose: () => void;
  onCancelSubscription: (id: string) => void;
  onDeleteSubscription: (id: string) => void;
  onTogglePause: (id: string) => void;
  onNoteChange: (id: string, note: SubscriptionNote) => void;
  onReminderChange: (id: string, days: ReminderDays) => void;
};

/** Детали подписки: срок, платежи, напоминания, заметка, отмена и пауза. */
export function DetailsSheet({
  subscription,
  currency,
  now,
  onClose,
  onCancelSubscription,
  onDeleteSubscription,
  onTogglePause,
  onNoteChange,
  onReminderChange,
}: DetailsSheetProps) {
  const { height: windowHeight } = useWindowDimensions();

  if (!subscription) return null;

  const status = statusOf(subscription, now);
  const schedule = paymentSchedule(subscription);
  const daysLeft = Math.max(0, daysBetween(now, subscription.endsAt));
  const share = remainingShare(subscription, now);
  const priceLabel = subscription.period === 'month' ? '/ мес' : '/ год';

  function confirmCancel() {
    const target = subscription;
    if (!target) return;

    Alert.alert(
      'Отменить подписку?',
      `${target.name} останется доступна до ${formatFullDate(target.endsAt)}. ` +
        'Возврат за текущий оплаченный период сервис обычно не делает.',
      [
        { text: 'Оставить', style: 'cancel' },
        { text: 'Отменить', style: 'destructive', onPress: () => onCancelSubscription(target.id) },
      ],
    );
  }

  function confirmDelete() {
    const target = subscription;
    if (!target) return;

    Alert.alert(
      'Удалить подписку?',
      `${target.name} исчезнет из списка вместе с историей по ней. Это действие нельзя отменить.`,
      [
        { text: 'Оставить', style: 'cancel' },
        { text: 'Удалить', style: 'destructive', onPress: () => onDeleteSubscription(target.id) },
      ],
    );
  }

  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Закрыть детали подписки"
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
                  {CATEGORY_LABELS[subscription.category]}
                  {subscription.plan ? ` · ${subscription.plan}` : ''}
                </Text>

                <View style={styles.statusChip}>
                  <StatusDot
                    size={12}
                    color={subscription.isCancelled ? palette.textMuted : palette.success}
                  />
                  <Text style={styles.statusText}>
                    {subscription.isPaused ? 'Пауза' : STATUS_LABELS[status]}
                  </Text>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Закрыть"
                onPress={onClose}
                style={styles.close}>
                <CloseIcon size={22} color={palette.textMuted} />
              </Pressable>
            </View>

            <View style={styles.progressCard}>
              <View style={styles.progressText}>
                <Text style={styles.progressLabel}>Осталось до конца подписки</Text>
                <Text style={styles.progressValue}>
                  {daysLeft > 0 ? `${daysLeft} ${daysLeftWord(daysLeft)}` : 'Истекла'}
                </Text>
                <Text style={styles.progressDate}>До {formatFullDate(subscription.endsAt)}</Text>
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
                label="Стоимость"
                value={`${formatMoney(subscription.isTrial ? 0 : subscription.price, currency)} ${priceLabel}`}
              />
              <View style={styles.infoDivider} />
              <InfoRow
                icon={<CalendarOutlineIcon size={16} color={palette.accent} />}
                label="Следующее списание"
                value={formatFullDate(subscription.nextPaymentAt)}
              />
              <View style={styles.infoDivider} />
              <InfoRow
                icon={<Text style={styles.infoGlyph}>🏷</Text>}
                label="Заметка"
                value={subscription.note === 'work' ? 'Работа' : 'Личное'}
              />
            </View>

            <Text style={styles.sectionTitle}>График платежей</Text>
            {subscription.isCancelled ? (
              <Text style={styles.hint}>
                Подписка отменена: списаний больше не будет, доступ сохранится до{' '}
                {formatFullDate(subscription.endsAt)}.
              </Text>
            ) : (
              <View style={styles.schedule}>
                {schedule.map((row) => (
                  <View key={row.date.toISOString()} style={styles.scheduleRow}>
                    <CalendarOutlineIcon size={16} color={palette.textMuted} />
                    <Text style={styles.scheduleDate}>{formatFullDate(row.date)}</Text>
                    <Text style={styles.scheduleAmount}>
                      {formatMoney(row.amount, currency)}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            <Text style={styles.sectionTitle}>Заметка</Text>
            <Segmented
              value={subscription.note}
              options={NOTE_OPTIONS}
              onChange={(note) => onNoteChange(subscription.id, note)}
            />

            <Text style={styles.sectionTitle}>Напомнить о списании</Text>
            <Segmented
              value={subscription.reminderDays}
              options={REMINDER_OPTIONS}
              onChange={(days) => onReminderChange(subscription.id, days)}
            />

            <Text style={styles.sectionTitle}>Отмена</Text>
            <Text style={styles.hint}>
              Отмена оформляется на стороне сервиса: откройте сайт {subscription.name} → раздел
              «Аккаунт» или «Подписка» → «Отменить подписку». Отметка здесь нужна, чтобы приложение
              перестало напоминать о платеже и не считало его в расходах.
            </Text>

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
                {subscription.isCancelled ? 'Подписка отменена' : 'Отменить подписку'}
              </Text>
            </Pressable>

            {subscription.canPause ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => onTogglePause(subscription.id)}
                style={({ pressed }) => [styles.outlineButton, pressed && styles.buttonPressed]}>
                <Text style={styles.outlineLabel}>
                  {subscription.isPaused ? 'Возобновить' : 'Пауза'}
                </Text>
              </Pressable>
            ) : (
              <Text style={styles.hintSmall}>
                Сервис не поддерживает паузу — доступна только отмена.
              </Text>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={confirmDelete}
              style={({ pressed }) => [styles.deleteButton, pressed && styles.buttonPressed]}>
              <Text style={styles.deleteLabel}>Удалить подписку</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** «1 день», «12 дней» — слово к числу дней. */
function daysLeftWord(count: number): string {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return 'дней';
  if (last === 1) return 'день';
  if (last >= 2 && last <= 4) return 'дня';
  return 'дней';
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
