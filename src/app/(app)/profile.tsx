import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionDialog } from '@/components/action-dialog';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { MessageDialog } from '@/components/message-dialog';
import { signOut } from '@/features/auth/google-sign-in';
import { CURRENCIES, findCurrency } from '@/features/finance/currencies';
import { cancelScheduledNotifications, ensurePermission } from '@/features/notifications/service';
import { ActionCard } from '@/features/profile/components/action-card';
import { NotificationsDialog } from '@/features/profile/components/notifications-dialog';
import { UserCard } from '@/features/profile/components/user-card';
import {
  subscribeToUserProfile,
  updateCurrency,
  updateNotificationSettings,
  type UserProfile,
} from '@/features/user/user-document';
import { useTranslation } from '@/i18n';
import { LANGUAGES } from '@/i18n/types';
import { toUserMessage } from '@/lib/errors';
import { useAuthStore } from '@/store/auth-store';
import { useConnectionStore } from '@/store/connection-store';
import { reportSyncError } from '@/store/sync-error-store';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

/**
 * Экран «Профиль» по макету: аккаунт, уведомления, категории, язык, валюта и выход.
 *
 * Напоминания — один переключатель внутри шторки; отдельного выбора разделов
 * больше нет, планировщик либо включён, либо нет.
 */
export default function ProfileScreen() {
  const router = useRouter();
  const { t, language, setLanguage } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const uid = user?.uid ?? null;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [currency, setCurrency] = useState('BYN');
  /** Данные из локального кэша: сервер недоступен. */
  const isOffline = useConnectionStore((state) => state.offline);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [isBusyNotifications, setIsBusyNotifications] = useState(false);
  /** Идёт смена валюты: второе нажатие не должно обогнать первое. */
  const [isBusyCurrency, setIsBusyCurrency] = useState(false);
  /** Система не даёт показывать уведомления — предлагаем открыть настройки. */
  const [isPermissionDenied, setIsPermissionDenied] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false);
  /** Открыта шторка уведомлений (один переключатель внутри). */
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  /** Какой список выбора открыт: валюта, язык или никакой. */
  const [picker, setPicker] = useState<'currency' | 'language' | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    if (!uid) return;

    return subscribeToUserProfile(uid, (snapshot) => {
      setProfile(snapshot.profile);
      setCurrency(snapshot.profile?.currency ?? 'BYN');
      setNotificationsEnabled(snapshot.profile?.notificationsEnabled ?? false);
    });
  }, [uid]);

  const displayName = profile?.displayName ?? user?.displayName ?? t('common.viewer');
  const email = profile?.email ?? user?.email ?? '—';
  const photoURL = profile?.photoURL ?? user?.photoURL ?? null;

  // Язык показываем его собственным названием: «Русский» и «English» не
  // переводятся, иначе в английском списке не найти русский пункт.
  const currentLanguage = LANGUAGES.find((item) => item.code === language) ?? LANGUAGES[0];
  const currencyName = findCurrency(currency)
    ? t(findCurrency(currency)!.nameKey)
    : t('profile.section.currencyFallback');

  function reportFailure(cause: unknown, title: string) {
    setError({ title, message: toUserMessage(cause, title) });
  }

  /**
   * Включает или выключает напоминания.
   *
   * Разрешение системы спрашиваем только при включении: выключение не должно
   * дёргать диалог.
   */
  async function setNotifications(next: boolean) {
    if (!uid || isBusyNotifications) return;

    const previous = notificationsEnabled;
    if (next === previous) return;

    setNotificationsEnabled(next);
    setIsBusyNotifications(true);

    try {
      if (next) {
        const permission = await ensurePermission();

        if (!permission.granted) {
          // Отказ системы: переключатель откатываем, а человеку объясняем, где
          // это менять — сам он туда не догадается.
          setNotificationsEnabled(false);
          setIsPermissionDenied(true);
          return;
        }
      } else {
        // Выключили — снимаем уже назначенные напоминания, иначе они придут.
        await cancelScheduledNotifications();
      }

      await updateNotificationSettings(uid, next);
    } catch (cause) {
      setNotificationsEnabled(previous);
      reportFailure(cause, t('profile.saveFailedNotification'));
    } finally {
      setIsBusyNotifications(false);
    }
  }

  /** Валюта: меняем сразу, а при ошибке возвращаем прежнюю. */
  async function selectCurrency(code: string) {
    setPicker(null);
    if (!uid || code === currency || isBusyCurrency) return;

    const previous = currency;
    setCurrency(code);
    setIsBusyCurrency(true);

    try {
      await updateCurrency(uid, code);
    } catch (cause) {
      setCurrency(previous);
      reportFailure(cause, t('profile.saveFailedCurrency'));
    } finally {
      setIsBusyCurrency(false);
    }
  }

  async function performSignOut() {
    if (isSigningOut) return;

    setIsConfirmingSignOut(false);
    setIsSigningOut(true);

    try {
      // Напоминания прошлого аккаунта не должны приходить следующему.
      await cancelScheduledNotifications();
      await signOut();
    } catch (cause) {
      reportSyncError(toUserMessage(cause, t('profile.saveFailedSignOut')), t('profile.signOutFailedTitle'));
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <SafeAreaView style={styles.flex} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{t('profile.title')}</Text>

        <UserCard displayName={displayName} email={email} photoURL={photoURL} />

        <ActionCard
          icon={<Feather name="bell" size={20} color={design.card} />}
          tileColor="#DCE7FB"
          title={t('profile.notifications.title')}
          subtitle={
            notificationsEnabled
              ? t('profile.notifications.on')
              : t('profile.notifications.off')
          }
          onPress={() => setIsNotificationsOpen(true)}
        />

        <ActionCard
          icon={<Feather name="folder" size={20} color="#EFA14B" />}
          tileColor="#FBC98F"
          title={t('profile.section.categories')}
          subtitle={t('profile.section.categoriesSubtitle')}
          onPress={() => router.push('/categories')}
        />

        <ActionCard
          icon={<Feather name="dollar-sign" size={20} color="#3E9F6E" />}
          tileColor="#D5F0E1"
          title={t('profile.section.currency')}
          subtitle={t('profile.section.currencySubtitle', { code: currency, name: currencyName })}
          onPress={() => setPicker('currency')}
        />

        <ActionCard
          icon={<Feather name="globe" size={20} color={design.card} />}
          tileColor="#DCE7FB"
          title={t('profile.section.language')}
          subtitle={t('profile.section.languageSubtitle', {
            code: currentLanguage.code.toUpperCase(),
            name: currentLanguage.label,
          })}
          onPress={() => setPicker('language')}
        />

        <ActionCard
          icon={<Feather name="log-out" size={20} color="#E0655A" />}
          tileColor="#F79E97"
          title={isSigningOut ? t('profile.signOut.pending') : t('profile.signOut')}
          subtitle={t('profile.signOut.hint')}
          onPress={() => setIsConfirmingSignOut(true)}
        />

        {/* Состояние связи с базой: служебная деталь, её место в конце профиля. */}
        <View style={styles.syncRow}>
          <View style={[styles.syncDot, { backgroundColor: isOffline ? design.muted : design.green }]} />
          <Text style={styles.syncText}>
            {isOffline ? t('profile.sync.offline') : t('profile.sync.online')}
          </Text>
        </View>
      </ScrollView>

      <ActionDialog
        visible={picker === 'currency'}
        title={t('profile.section.currency')}
        message={t('profile.pickCurrency')}
        actions={CURRENCIES.map((item) => ({
          key: item.code,
          label: `${item.code} — ${t(item.nameKey)}`,
          onPress: () => void selectCurrency(item.code),
        }))}
        onClose={() => setPicker(null)}
      />

      <ActionDialog
        visible={picker === 'language'}
        title={t('profile.section.language')}
        message={t('profile.pickLanguage')}
        actions={LANGUAGES.map((item) => ({
          key: item.code,
          label: item.label,
          onPress: () => {
            setPicker(null);
            setLanguage(item.code);
          },
        }))}
        onClose={() => setPicker(null)}
      />

      <NotificationsDialog
        visible={isNotificationsOpen}
        enabled={notificationsEnabled}
        busy={isBusyNotifications}
        onToggle={setNotifications}
        onClose={() => setIsNotificationsOpen(false)}
      />

      {/* Выход — общий диалог приложения: по центру, «Остаться» / «Выйти». */}
      <ConfirmDialog
        visible={isConfirmingSignOut}
        title={t('profile.signOut.confirmTitle')}
        message={t('profile.signOut.question')}
        confirmLabel={t('entry.exitConfirm')}
        cancelLabel={t('common.stay')}
        destructive
        onConfirm={performSignOut}
        onCancel={() => setIsConfirmingSignOut(false)}
      />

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

      <MessageDialog
        visible={error !== null}
        title={error?.title ?? ''}
        message={error?.message ?? ''}
        onClose={() => setError(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  /** Строка связи с базой: точка и подпись. */
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
    marginBottom: 8,
  },
  syncDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  syncText: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 108,
    gap: 14,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 30,
  },
});
