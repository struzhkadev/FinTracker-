import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { HintCard } from '@/components/hint-card';
import { TabIcon, type TabIconName } from '@/components/tab-icons';
import { signOut } from '@/features/auth/google-sign-in';
import { CURRENCIES, findCurrency } from '@/features/finance/currencies';
import { cancelScheduledNotifications, ensurePermission } from '@/features/notifications/service';
import {
  subscribeToUserProfile,
  updateCurrency,
  updateNotificationSettings,
} from '@/features/user/user-document';
import { useTranslation } from '@/i18n';
import { LANGUAGES } from '@/i18n/types';
import { toUserMessage } from '@/lib/errors';
import { useAuthStore } from '@/store/auth-store';
import { reportSyncError } from '@/store/sync-error-store';
import { palette, radii, softShadow } from '@/theme/palette';

type SectionProps = {
  icon: TabIconName;
  iconColor: string;
  iconBackground: string;
  title: string;
  subtitle: string;
  /**
   * Текстовый бейдж вместо иконки (`RU` / `EN`). Буквы понятнее картинки, когда
   * раздел про язык: видно текущий язык, не раскрывая список.
   */
  badge?: string;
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
  badge,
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
          {badge ? (
            <Text style={[styles.sectionBadge, { color: iconColor }]}>{badge}</Text>
          ) : (
            <TabIcon name={icon} size={20} color={iconColor} />
          )}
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
  const { t, language, setLanguage } = useTranslation();
  const user = useAuthStore((state) => state.user);

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  /** Язык интерфейса: меняется здесь и сразу применяется ко всем экранам. */
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  /** Валюта профиля и состояние её переключения. */
  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const [currency, setCurrency] = useState('BYN');
  const [isChangingCurrency, setIsChangingCurrency] = useState(false);
  /** Один переключатель на все напоминания; значение живёт в профиле. */
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [isChangingNotifications, setIsChangingNotifications] = useState(false);
  /** Система не даёт показывать уведомления — предлагаем открыть настройки. */
  const [isPermissionDenied, setIsPermissionDenied] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  /** Спрашиваем подтверждение выхода своим окном, а не системным. */
  const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false);
  /** Состояние связи с базой: онлайн или данные из локального кэша. */
  const [syncState, setSyncState] = useState<'loading' | 'online' | 'offline'>('loading');
  /** Не заполнены остаток и доход — без них не считаются «свободно» и прогноз. */
  const [needsMoney, setNeedsMoney] = useState(false);

  // Название валюты — подпись интерфейса: берём по ключу, а не из кода.
  const currencyInfo = findCurrency(currency);
  const currencyName = currencyInfo ? t(currencyInfo.nameKey) : t('profile.section.currencyFallback');

  // Язык показываем его собственным названием: «Русский» и «English» не
  // переводятся, иначе в английском списке не найти русский пункт.
  const currentLanguage = LANGUAGES.find((item) => item.code === language) ?? LANGUAGES[0];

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
      setNotificationsEnabled(snapshot.profile?.notificationsEnabled ?? false);
      setCurrency(snapshot.profile?.currency ?? 'BYN');
    });
  }, [user?.uid]);

  /**
   * Смена валюты.
   *
   * Меняем значение сразу, чтобы не ждать сети, а если запись не пройдёт —
   * возвращаем прежнюю, чтобы подпись не расходилась с профилем.
   */
  async function selectCurrency(code: string) {
    const uid = user?.uid;
    if (!uid || code === currency || isChangingCurrency) return;

    const previous = currency;
    setIsChangingCurrency(true);
    setCurrency(code);

    try {
      await updateCurrency(uid, code);
      setIsCurrencyOpen(false);
    } catch (cause) {
      setCurrency(previous);
      reportSyncError(toUserMessage(cause, t('profile.saveFailedCurrency')));
    } finally {
      setIsChangingCurrency(false);
    }
  }

  const displayName = user?.displayName ?? t('common.viewer');
  const email = user?.email ?? '—';
  const photoURL = user?.photoURL ?? null;
  const initials = displayName.trim().charAt(0).toUpperCase() || '?';
  const isVerified = user?.emailVerified ?? false;

  /**
   * Переключатель напоминаний.
   *
   * При включении первым делом спрашиваем разрешение системы: без него
   * уведомления не покажутся, и включать «в пустоту» нельзя. При выключении
   * снимаем всё запланированное, чтобы уже назначенные напоминания не пришли.
   */
  async function toggleNotifications(next: boolean) {
    const uid = user?.uid;
    if (!uid || isChangingNotifications) return;

    setIsChangingNotifications(true);

    try {
      if (!next) {
        setNotificationsEnabled(false);
        await updateNotificationSettings(uid, false);
        await cancelScheduledNotifications();
        return;
      }

      const permission = await ensurePermission();

      if (!permission.granted) {
        // Отказ системы: переключатель остаётся выключенным, а человеку
        // объясняем, где это менять — сам он туда не догадается.
        setIsPermissionDenied(true);
        return;
      }

      setNotificationsEnabled(true);
      await updateNotificationSettings(uid, true);
    } catch (cause) {
      setNotificationsEnabled(!next);
      reportSyncError(toUserMessage(cause, t('profile.saveFailedNotification')));
    } finally {
      setIsChangingNotifications(false);
    }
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
      reportSyncError(toUserMessage(cause, t('profile.saveFailedSignOut')), t('profile.signOutFailedTitle'));
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{t('profile.title')}</Text>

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
                {isVerified ? t('profile.status.active') : t('profile.status.unverified')}
              </Text>
            </View>
          </View>
        </View>

        {/* Мягкая подсказка: без остатка и дохода не посчитать «свободно» и
            прогноз. Не блокируем — просто говорим, что даст заполнение. */}
        {needsMoney ? (
          <HintCard
            icon="📝"
            text={t('profile.moneyHint')}
            actionLabel={t('profile.moneyHintAction')}
            onPress={() => router.push('/balance')}
          />
        ) : null}

        {/* Категории — обычный блок-ссылка, как «Уведомления» и «Выйти»:
            нажал карточку — открылся экран категорий. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('profile.settings.categories')}
          onPress={() => router.push('/categories')}
          style={({ pressed }) => [styles.card, styles.link, pressed && styles.pressed]}>
          <View style={[styles.sectionIcon, { backgroundColor: palette.successSoft }]}>
            <TabIcon name="wallet" size={20} color={palette.success} />
          </View>
          <View style={styles.sectionText}>
            <Text style={styles.sectionTitle}>{t('profile.section.categories')}</Text>
            <Text style={styles.sectionSubtitle}>{t('profile.section.categoriesSubtitle')}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        {/* Валюта: переключение меняет только формат сумм, данные не трогаем. */}
        <Section
          icon="sliders"
          iconColor={palette.accent}
          iconBackground={palette.accentSofter}
          title={t('profile.section.currency')}
          subtitle={t('profile.section.currencySubtitle', { code: currency, name: currencyName })}
          isOpen={isCurrencyOpen}
          onToggle={() => setIsCurrencyOpen((value) => !value)}>
          {CURRENCIES.map((item, index) => {
            const selected = item.code === currency;

            return (
              <View key={item.code}>
                {index > 0 ? <View style={styles.divider} /> : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  disabled={isChangingCurrency}
                  onPress={() => selectCurrency(item.code)}
                  style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                  <View
                    style={[
                      styles.currencySymbolBox,
                      selected && { backgroundColor: palette.accentSoft },
                    ]}>
                    <Text
                      style={[
                        styles.currencySymbol,
                        selected && { color: palette.accent },
                      ]}>
                      {item.symbol}
                    </Text>
                  </View>
                  <Text style={[styles.rowLabel, selected && styles.rowLabelSelected]}>
                    {t(item.nameKey)}
                  </Text>
                  <Text style={[styles.currencyCode, selected && { color: palette.accent }]}>
                    {item.code}
                  </Text>
                  {selected ? <Text style={styles.currencyCheck}>✓</Text> : null}
                </Pressable>
              </View>
            );
          })}
        </Section>

        {/* Язык: применяется сразу — экран перерисовывается без перезапуска. */}
        <Section
          icon="profile"
          iconColor={palette.warning}
          iconBackground={palette.warningSoft}
          badge={currentLanguage.code.toUpperCase()}
          title={t('profile.section.language')}
          subtitle={t('profile.section.languageSubtitle', {
            code: currentLanguage.code.toUpperCase(),
            name: currentLanguage.label,
          })}
          isOpen={isLanguageOpen}
          onToggle={() => setIsLanguageOpen((value) => !value)}>
          {LANGUAGES.map((item, index) => {
            const selected = item.code === language;

            return (
              <View key={item.code}>
                {index > 0 ? <View style={styles.divider} /> : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setLanguage(item.code);
                    setIsLanguageOpen(false);
                  }}
                  style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                  <View
                    style={[
                      styles.currencySymbolBox,
                      selected && { backgroundColor: palette.accentSoft },
                    ]}>
                    <Text
                      style={[styles.currencySymbol, selected && { color: palette.accent }]}>
                      {item.code.toUpperCase()}
                    </Text>
                  </View>
                  <Text style={[styles.rowLabel, selected && styles.rowLabelSelected]}>
                    {item.label}
                  </Text>
                  {selected ? <Text style={styles.currencyCheck}>✓</Text> : null}
                </Pressable>
              </View>
            );
          })}
        </Section>

        <Section
          icon="bell"
          iconColor={palette.violet}
          iconBackground={palette.violetSoft}
          title={t('profile.notifications.title')}
          subtitle={t('profile.notifications.subtitle')}
          isOpen={isNotificationsOpen}
          onToggle={() => setIsNotificationsOpen((value) => !value)}>
          {/* Описание вместо набора галочек: человеку важно знать, что именно
              придёт, а не настраивать каналы, которых у него не было. */}
          <View style={styles.notificationInfo}>
            <Text style={styles.notificationInfoText}>{t('profile.notifications.what')}</Text>
            <Text style={styles.notificationInfoText}>{t('profile.notifications.digest')}</Text>
          </View>

          <View style={styles.divider} />
          <View style={styles.row}>
            <View style={[styles.rowIcon, { backgroundColor: palette.violetSoft }]}>
              <TabIcon name="bell" size={18} color={palette.violet} />
            </View>
            <Text style={styles.rowLabel}>{t('profile.notifications.enable')}</Text>
            <Switch
              value={notificationsEnabled}
              onValueChange={toggleNotifications}
              disabled={isChangingNotifications}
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
              {isSigningOut ? t('profile.signOut.pending') : t('profile.signOut')}
            </Text>
            <Text style={styles.sectionSubtitle}>{t('profile.signOut.hint')}</Text>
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
              ? t('profile.sync.online')
              : syncState === 'offline'
                ? t('profile.sync.offline')
                : t('profile.sync.loading')}
          </Text>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={isConfirmingSignOut}
        title={t('profile.signOut.confirmTitle')}
        message={t('profile.signOut.confirmText')}
        confirmLabel={t('profile.signOut.confirmAction')}
        cancelLabel={t('common.stay')}
        destructive
        onConfirm={() => {
          void performSignOut();
        }}
        onCancel={() => setIsConfirmingSignOut(false)}
      />

      {/* Разрешение выключено на уровне системы — программно вернуть его нельзя,
          поэтому ведём в настройки Android. */}
      <ConfirmDialog
        visible={isPermissionDenied}
        title={t('profile.systemNotifications.title')}
        message={t('profile.systemNotifications.text')}
        confirmLabel={t('profile.systemNotifications.open')}
        cancelLabel={t('profile.systemNotifications.later')}
        onConfirm={() => {
          setIsPermissionDenied(false);
          void Linking.openSettings();
        }}
        onCancel={() => setIsPermissionDenied(false)}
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
  sectionBadge: {
    fontSize: 13,
    fontWeight: '800',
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
  notificationInfo: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 8,
  },
  notificationInfoText: {
    color: palette.textMuted,
    fontSize: 13,
    lineHeight: 19,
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
  rowLabelSelected: {
    fontWeight: '600',
  },
  currencySymbolBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.neutralSoft,
  },
  currencySymbol: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '700',
  },
  currencyCode: {
    color: palette.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  currencyCheck: {
    color: palette.accent,
    fontSize: 16,
    fontWeight: '700',
  },
  /** Блок-ссылка: та же карточка, что и у «Выйти», но без своей подложки. */
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
});
