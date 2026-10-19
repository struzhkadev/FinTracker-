import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { HintCard } from '@/components/hint-card';
import { TabIcon, type TabIconName } from '@/components/tab-icons';
import { signOut } from '@/features/auth/google-sign-in';
import { subscribeToUserProfile } from '@/features/user/user-document';
import { toUserMessage } from '@/lib/errors';
import { useAuthStore } from '@/store/auth-store';
import { reportSyncError } from '@/store/sync-error-store';
import { palette, radii, softShadow } from '@/theme/palette';

/** Пункты настроек. Логики пока нет — по макету они выглядят неактивными. */
const SETTINGS_ITEMS: readonly { key: string; label: string; hint: string }[] = [
  { key: 'currency', label: 'Валюта и формат сумм', hint: 'скоро' },
  { key: 'theme', label: 'Тема оформления', hint: 'скоро' },
  { key: 'export', label: 'Экспорт данных', hint: 'скоро' },
  { key: 'about', label: 'О приложении', hint: '0.1.0' },
];

type NotificationKey = 'subscriptions' | 'analytics' | 'balance' | 'goals';

/** Категории уведомлений: каждая со своим цветом иконки, как в макете. */
const NOTIFICATION_CHANNELS: readonly {
  key: NotificationKey;
  label: string;
  icon: TabIconName;
  color: string;
  background: string;
}[] = [
  {
    key: 'subscriptions',
    label: 'О подписках',
    icon: 'subscriptions',
    color: palette.violet,
    background: palette.violetSoft,
  },
  {
    key: 'analytics',
    label: 'Об аналитике',
    icon: 'analytics',
    color: palette.accent,
    background: palette.accentSofter,
  },
  {
    key: 'balance',
    label: 'О балансе',
    icon: 'wallet',
    color: palette.success,
    background: palette.successSoft,
  },
  {
    key: 'goals',
    label: 'О целях',
    icon: 'target',
    color: palette.warning,
    background: palette.warningSoft,
  },
];

type SectionProps = {
  icon: TabIconName;
  iconColor: string;
  iconBackground: string;
  title: string;
  subtitle: string;
  /** Разделы без раскрытия (`isOpen` не передан) показывают содержимое всегда. */
  isOpen?: boolean;
  onToggle?: () => void;
  children: React.ReactNode;
};

/** Раздел профиля: шапка с иконкой и содержимое под ней. */
function Section({
  icon,
  iconColor,
  iconBackground,
  title,
  subtitle,
  isOpen,
  onToggle,
  children,
}: SectionProps) {
  // Без обработчика раздел некуда раскрывать: он всегда открыт и без шеврона.
  const collapsible = onToggle !== undefined;
  const expanded = collapsible ? isOpen === true : true;

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole={collapsible ? 'button' : undefined}
        accessibilityState={collapsible ? { expanded } : undefined}
        onPress={onToggle}
        disabled={!collapsible}
        style={({ pressed }) => [styles.sectionHeader, pressed && styles.pressed]}>
        <View style={[styles.sectionIcon, { backgroundColor: iconBackground }]}>
          <TabIcon name={icon} size={20} color={iconColor} />
        </View>

        <View style={styles.sectionText}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        </View>

        {collapsible ? <Text style={[styles.chevron, expanded && styles.chevronOpen]}>›</Text> : null}
      </Pressable>

      {expanded ? <View style={styles.sectionBody}>{children}</View> : null}
    </View>
  );
}

/**
 * Экран профиля.
 *
 * Данные берём из аккаунта: имя, почта и аватар приходят из Google, поэтому
 * менять их в приложении нечего. Настройки и уведомления — заготовки: у первой
 * пункты неактивны, у второй переключатели работают, но никуда не отправляются.
 */
export default function ProfileScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [allNotifications, setAllNotifications] = useState(true);
  const [channels, setChannels] = useState<Record<NotificationKey, boolean>>({
    subscriptions: true,
    analytics: true,
    balance: true,
    goals: true,
  });
  const [isSigningOut, setIsSigningOut] = useState(false);
  /** Спрашиваем подтверждение выхода своим окном, а не системным. */
  const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false);
  /** Состояние связи с базой: онлайн или данные из локального кэша. */
  const [syncState, setSyncState] = useState<'loading' | 'online' | 'offline'>('loading');
  /** Не заполнены остаток и доход — без них не считаются «свободно» и прогноз. */
  const [needsMoney, setNeedsMoney] = useState(false);

  useEffect(() => {
    const uid = user?.uid;
    if (!uid) return;

    return subscribeToUserProfile(uid, (snapshot) => {
      setSyncState(!snapshot.profile ? 'loading' : snapshot.fromCache ? 'offline' : 'online');
      setNeedsMoney(
        !snapshot.profile ||
          snapshot.profile.currentBalance === null ||
          snapshot.profile.monthlyIncome === null,
      );
    });
  }, [user?.uid]);

  const displayName = user?.displayName ?? 'Пользователь';
  const email = user?.email ?? '—';
  const photoURL = user?.photoURL ?? null;
  const initials = displayName.trim().charAt(0).toUpperCase() || '?';
  const isVerified = user?.emailVerified ?? false;

  function toggleChannel(key: NotificationKey) {
    setChannels((current) => ({ ...current, [key]: !current[key] }));
  }

  function confirmSignOut() {
    setIsConfirmingSignOut(true);
  }

  async function performSignOut() {
    setIsConfirmingSignOut(false);
    setIsSigningOut(true);
    try {
      await signOut();
    } catch (cause) {
      // Раньше ошибка выхода терялась в необработанном reject: кнопка просто
      // возвращалась в исходное состояние без объяснения.
      reportSyncError(toUserMessage(cause, 'Не удалось выйти из аккаунта.'), 'Выход не выполнен');
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Профиль</Text>

        <View style={[styles.card, styles.identity]}>
          {photoURL ? (
            <Image source={{ uri: photoURL }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          )}

          <View style={styles.identityText}>
            <Text style={styles.name} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {email}
            </Text>

            <View
              style={[
                styles.statusChip,
                { backgroundColor: isVerified ? palette.successSoft : palette.warningSoft },
              ]}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: isVerified ? palette.success : palette.warning },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: isVerified ? palette.success : palette.warning },
                ]}>
                {isVerified ? 'Активен' : 'Почта не подтверждена'}
              </Text>
            </View>
          </View>
        </View>

        {/* Мягкая подсказка: без остатка и дохода не посчитать «свободно» и
            прогноз. Не блокируем — просто говорим, что даст заполнение. */}
        {needsMoney ? (
          <HintCard
            icon="📝"
            text="Не заполнены остаток и доход. Укажите их — приложение посчитает, сколько денег свободно, и сможет прогнозировать месяц."
            actionLabel="Указать в Балансе"
            onPress={() => router.push('/balance')}
          />
        ) : null}

        {/* Категории — отдельный блок, а не пункт настроек: это рабочий
            инструмент, которым пользуются постоянно, а не разовая настройка.
            В самих настройках оставлены заглушки. */}
        <Section
          icon="wallet"
          iconColor={palette.success}
          iconBackground={palette.successSoft}
          title="Категории"
          subtitle="Расходы и источники дохода">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Открыть категории расходов и доходов"
            onPress={() => router.push('/categories')}
            style={styles.row}>
            <Text style={styles.rowLabel}>Категории расходов и доходов</Text>
            <Text style={styles.rowChevron}>›</Text>
          </Pressable>
        </Section>

        <Section
          icon="sliders"
          iconColor={palette.accent}
          iconBackground={palette.accentSofter}
          title="Настройки"
          subtitle="Валюта, данные"
          isOpen={isSettingsOpen}
          onToggle={() => setIsSettingsOpen((value) => !value)}>
          {SETTINGS_ITEMS.map((item, index) => (
            <View key={item.key}>
              {index > 0 ? <View style={styles.divider} /> : null}
              {/* Пункты пока неактивны: логики за ними нет. */}
              <View style={styles.row}>
                <Text style={styles.rowLabelMuted}>{item.label}</Text>
                <View style={styles.soonChip}>
                  <Text style={styles.soonText}>{item.hint}</Text>
                </View>
              </View>
            </View>
          ))}
        </Section>

        <Section
          icon="bell"
          iconColor={palette.violet}
          iconBackground={palette.violetSoft}
          title="Уведомления"
          subtitle="Настройка оповещений"
          isOpen={isNotificationsOpen}
          onToggle={() => setIsNotificationsOpen((value) => !value)}>
          {/* Выключенный общий переключатель убирает категории: так пользователь
              видит, что настраивать больше нечего. */}
          {allNotifications
            ? NOTIFICATION_CHANNELS.map((channel, index) => (
                <View key={channel.key}>
                  {index > 0 ? <View style={styles.divider} /> : null}
                  <View style={styles.row}>
                    <View style={[styles.rowIcon, { backgroundColor: channel.background }]}>
                      <TabIcon name={channel.icon} size={18} color={channel.color} />
                    </View>
                    <Text style={styles.rowLabel}>{channel.label}</Text>
                    <Switch
                      value={channels[channel.key]}
                      onValueChange={() => toggleChannel(channel.key)}
                      trackColor={{ true: palette.accent, false: palette.border }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                </View>
              ))
            : null}

          <View style={styles.divider} />
          <View style={styles.row}>
            <View style={[styles.rowIcon, { backgroundColor: palette.neutralSoft }]}>
              <TabIcon name="bell" size={18} color={palette.textMuted} />
            </View>
            <Text style={styles.rowLabel}>Все уведомления приложения</Text>
            <Switch
              value={allNotifications}
              onValueChange={setAllNotifications}
              trackColor={{ true: palette.accent, false: palette.border }}
              thumbColor="#FFFFFF"
            />
          </View>
        </Section>

        <Pressable
          accessibilityRole="button"
          disabled={isSigningOut}
          onPress={confirmSignOut}
          style={({ pressed }) => [styles.card, styles.logout, pressed && styles.pressed]}>
          <View style={[styles.sectionIcon, { backgroundColor: palette.dangerSoft }]}>
            <TabIcon name="power" size={20} color={palette.danger} />
          </View>
          <View style={styles.sectionText}>
            <Text style={styles.sectionTitle}>
              {isSigningOut ? 'Выходим…' : 'Выйти из аккаунта'}
            </Text>
            <Text style={styles.sectionSubtitle}>Завершить сессию и выйти</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
        {/* Состояние связи с базой: служебная деталь, ей место в настройках,
            а не на главном экране. */}
        <View style={styles.syncRow}>
          <View
            style={[
              styles.syncDot,
              {
                backgroundColor:
                  syncState === 'online'
                    ? palette.success
                    : syncState === 'offline'
                      ? palette.warning
                      : palette.textMuted,
              },
            ]}
          />
          <Text style={styles.syncText}>
            {syncState === 'online'
              ? 'Онлайн-режим: профиль синхронизирован с БД'
              : syncState === 'offline'
                ? 'Оффлайн-режим: показан локальный кэш'
                : 'Читаем профиль…'}
          </Text>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={isConfirmingSignOut}
        title="Выйти из аккаунта?"
        message="Сессия завершится, придётся входить заново."
        confirmLabel="Выйти"
        cancelLabel="Остаться"
        destructive
        onConfirm={() => {
          void performSignOut();
        }}
        onCancel={() => setIsConfirmingSignOut(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  syncDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  syncText: {
    flex: 1,
    color: palette.textMuted,
    fontSize: 12,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 14,
  },
  title: {
    color: palette.text,
    fontSize: 28,
    fontWeight: '700',
    paddingBottom: 4,
  },
  card: {
    borderRadius: radii.card,
    backgroundColor: palette.card,
    ...softShadow,
  },
  pressed: {
    opacity: 0.85,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.accentSoft,
  },
  avatarText: {
    color: palette.accent,
    fontSize: 28,
    fontWeight: '700',
  },
  identityText: {
    flex: 1,
    gap: 4,
  },
  name: {
    color: palette.text,
    fontSize: 19,
    fontWeight: '700',
  },
  email: {
    color: palette.textMuted,
    fontSize: 13,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 2,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radii.chip,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  sectionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionText: {
    flex: 1,
    gap: 2,
  },
  sectionTitle: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  sectionSubtitle: {
    color: palette.textMuted,
    fontSize: 13,
  },
  chevron: {
    color: palette.textMuted,
    fontSize: 24,
    lineHeight: 26,
    transform: [{ rotate: '0deg' }],
  },
  chevronOpen: {
    transform: [{ rotate: '90deg' }],
  },
  sectionBody: {
    paddingBottom: 6,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 14,
    backgroundColor: palette.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    flex: 1,
    color: palette.text,
    fontSize: 14,
  },
  rowChevron: {
    color: palette.textMuted,
    fontSize: 20,
    fontWeight: '600',
  },
  rowLabelMuted: {
    flex: 1,
    color: palette.textMuted,
    fontSize: 14,
  },
  soonChip: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radii.chip,
    backgroundColor: palette.neutralSoft,
  },
  soonText: {
    color: palette.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
});
