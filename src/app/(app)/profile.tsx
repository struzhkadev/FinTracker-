import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionDialog } from '@/components/action-dialog';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { signOut } from '@/features/auth/sign-out';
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

export default function ProfileScreen() {
  const router = useRouter();
  const { t, language, setLanguage } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const uid = user?.uid ?? null;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [currency, setCurrency] = useState('BYN');
  const isOffline = useConnectionStore((state) => state.offline);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [isBusyNotifications, setIsBusyNotifications] = useState(false);
  const [isPermissionDenied, setIsPermissionDenied] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [picker, setPicker] = useState<'currency' | 'language' | null>(null);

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

  const currentLanguage = LANGUAGES.find((item) => item.code === language) ?? LANGUAGES[0];
  const matchedCurrency = findCurrency(currency);
  const currencyName = matchedCurrency
    ? t(matchedCurrency.nameKey)
    : t('profile.section.currencyFallback');

  function reportFailure(cause: unknown, title: string) {
    reportSyncError(toUserMessage(cause, title), title);
  }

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
          setIsNotificationsOpen(false);
          setNotificationsEnabled(false);
          setIsPermissionDenied(true);
          return;
        }
      } else {
        await cancelScheduledNotifications(uid);
      }

      void updateNotificationSettings(uid, next).catch((cause: unknown) => {
        setIsNotificationsOpen(false);
        setNotificationsEnabled(previous);
        reportFailure(cause, t('profile.saveFailedNotification'));
      });
    } catch (cause) {
      setIsNotificationsOpen(false);
      setNotificationsEnabled(previous);
      reportFailure(cause, t('profile.saveFailedNotification'));
    } finally {
      setIsBusyNotifications(false);
    }
  }

  function selectCurrency(code: string) {
    if (!uid || code === currency) return;

    const previous = currency;
    setCurrency(code);

    void updateCurrency(uid, code).catch((cause: unknown) => {
      setCurrency(previous);
      reportFailure(cause, t('profile.saveFailedCurrency'));
    });
  }

  async function performSignOut() {
    if (isSigningOut) return;

    setIsConfirmingSignOut(false);
    setIsSigningOut(true);

    try {
      // Cancel scheduled notifications on sign-out so they do not fire for the next account.
      await cancelScheduledNotifications(uid ?? undefined);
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
          tileColor={design.tileBlue}
          title={t('profile.notifications.title')}
          subtitle={
            notificationsEnabled
              ? t('profile.notifications.on')
              : t('profile.notifications.off')
          }
          onPress={() => setIsNotificationsOpen(true)}
        />

        <ActionCard
          icon={<Feather name="folder" size={20} color={design.iconAmber} />}
          tileColor={design.tileAmber}
          title={t('profile.section.categories')}
          subtitle={t('profile.section.categoriesSubtitle')}
          onPress={() => router.push('/categories')}
        />

        <ActionCard
          icon={<Feather name="dollar-sign" size={20} color={design.green} />}
          tileColor={design.greenSoft}
          title={t('profile.section.currency')}
          subtitle={t('profile.section.currencySubtitle', { code: currency, name: currencyName })}
          onPress={() => setPicker('currency')}
        />

        <ActionCard
          icon={<Feather name="globe" size={20} color={design.card} />}
          tileColor={design.tileBlue}
          title={t('profile.section.language')}
          subtitle={t('profile.section.languageSubtitle', {
            code: currentLanguage.code.toUpperCase(),
            name: currentLanguage.label,
          })}
          onPress={() => setPicker('language')}
        />

        <ActionCard
          icon={<Feather name="log-out" size={20} color={design.red} />}
          tileColor={design.tileRed}
          title={isSigningOut ? t('profile.signOut.pending') : t('profile.signOut')}
          subtitle={t('profile.signOut.hint')}
          disabled={isSigningOut}
          onPress={() => setIsConfirmingSignOut(true)}
        />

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
          onPress: () => selectCurrency(item.code),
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
          onPress: () => setLanguage(item.code),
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
