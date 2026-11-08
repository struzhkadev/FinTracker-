import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionDialog } from '@/components/action-dialog';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { MessageDialog } from '@/components/message-dialog';
import { MoneySheet } from '@/features/balance/components/money-sheet';
import { signOut } from '@/features/auth/google-sign-in';
import { CURRENCIES, findCurrency } from '@/features/finance/currencies';
import { cancelScheduledNotifications, ensurePermission } from '@/features/notifications/service';
import {
  DEFAULT_NOTIFICATION_TOPICS,
  anyTopicEnabled,
  type NotificationTopic,
  type NotificationTopics,
} from '@/features/notifications/topics';
import { ActionCard } from '@/features/profile/components/action-card';
import { MoneyCard } from '@/features/profile/components/money-card';
import { NotificationsCard } from '@/features/profile/components/notifications-card';
import { SignOutDialog } from '@/features/profile/components/sign-out-dialog';
import { UserCard } from '@/features/profile/components/user-card';
import {
  subscribeToUserProfile,
  updateCurrency,
  updateMoneySettings,
  updateNotificationTopics,
  type UserProfile,
} from '@/features/user/user-document';
import { useTranslation } from '@/i18n';
import { LANGUAGES } from '@/i18n/types';
import { toUserMessage } from '@/lib/errors';
import { useAuthStore } from '@/store/auth-store';
import { reportSyncError } from '@/store/sync-error-store';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

/**
 * Экран «Профиль» по макету: аккаунт, средства, оповещения, категории, язык,
 * валюта и выход.
 *
 * Переключатели оповещений настоящие: общий флаг и разделы лежат в документе
 * пользователя, а планировщик напоминаний отбрасывает то, что человек выключил
 * (`features/notifications/topics.ts`).
 */
export default function ProfileScreen() {
  const router = useRouter();
  const { t, language, setLanguage } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const uid = user?.uid ?? null;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [currency, setCurrency] = useState('BYN');
  const [topics, setTopics] = useState<NotificationTopics>(DEFAULT_NOTIFICATION_TOPICS);
  const [isBusyNotifications, setIsBusyNotifications] = useState(false);
  /** Система не даёт показывать уведомления — предлагаем открыть настройки. */
  const [isPermissionDenied, setIsPermissionDenied] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false);
  const [isEditingMoney, setIsEditingMoney] = useState(false);
  /** Какой список выбора открыт: валюта, язык или никакой. */
  const [picker, setPicker] = useState<'currency' | 'language' | null>(null);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    if (!uid) return;

    return subscribeToUserProfile(uid, (snapshot) => {
      setProfile(snapshot.profile);
      setCurrency(snapshot.profile?.currency ?? 'BYN');
      setTopics(snapshot.profile?.notificationTopics ?? DEFAULT_NOTIFICATION_TOPICS);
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
   * Применяет новый набор разделов.
   *
   * Разрешение системы спрашиваем только в момент, когда напоминания
   * включаются впервые (было выключено всё): повторные переключения разделов
   * не должны дёргать системный диалог.
   */
  async function applyTopics(next: NotificationTopics, previous: NotificationTopics) {
    if (!uid || isBusyNotifications) return;

    const wasOn = anyTopicEnabled(previous);
    const willBeOn = anyTopicEnabled(next);

    setTopics(next);
    setIsBusyNotifications(true);

    try {
      if (willBeOn && !wasOn) {
        const permission = await ensurePermission();

        if (!permission.granted) {
          // Отказ системы: выбор откатываем, а человеку объясняем, где это
          // менять — сам он туда не догадается.
          setTopics(previous);
          setIsPermissionDenied(true);
          return;
        }
      }

      if (!willBeOn && wasOn) {
        // Всё выключили — снимаем уже назначенные напоминания, иначе они придут.
        await cancelScheduledNotifications();
      }

      await updateNotificationTopics(uid, next);
    } catch (cause) {
      setTopics(previous);
      reportFailure(cause, t('profile.saveFailedNotification'));
    } finally {
      setIsBusyNotifications(false);
    }
  }

  function toggleTopic(topic: NotificationTopic, next: boolean) {
    void applyTopics({ ...topics, [topic]: next }, topics);
  }

  /** Общий переключатель: включает или выключает все разделы разом. */
  function toggleAll(next: boolean) {
    void applyTopics(
      {
        subscriptions: next,
        analytics: next,
        balance: next,
        goals: next,
      },
      topics,
    );
  }

  /** Валюта: меняем сразу, а при ошибке возвращаем прежнюю. */
  async function selectCurrency(code: string) {
    setPicker(null);
    if (!uid || code === currency) return;

    const previous = currency;
    setCurrency(code);

    try {
      await updateCurrency(uid, code);
    } catch (cause) {
      setCurrency(previous);
      reportFailure(cause, t('profile.saveFailedCurrency'));
    }
  }

  /** Остаток и доход: шторка общая с экраном «Баланс». */
  async function saveMoney(values: { startingBalance: number; monthlyIncome: number | null }) {
    if (!uid) return;

    setIsEditingMoney(false);

    try {
      await updateMoneySettings(uid, {
        currentBalance: values.startingBalance,
        monthlyIncome: values.monthlyIncome,
      });
    } catch (cause) {
      reportFailure(cause, t('profile.saveFailedMoney'));
    }
  }

  async function performSignOut() {
    setIsConfirmingSignOut(false);
    setIsSigningOut(true);

    try {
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

        <MoneyCard
          onOpen={() => setIsEditingMoney(true)}
          onAdd={() => setIsEditingMoney(true)}
        />

        <NotificationsCard
          topics={topics}
          busy={isBusyNotifications}
          onToggleTopic={toggleTopic}
          onToggleAll={toggleAll}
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
      </ScrollView>

      {isEditingMoney ? (
        <MoneySheet
          startingBalance={profile?.currentBalance ?? null}
          monthlyIncome={profile?.monthlyIncome ?? null}
          currency={currency}
          onClose={() => setIsEditingMoney(false)}
          onSubmit={saveMoney}
        />
      ) : null}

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

      <SignOutDialog
        visible={isConfirmingSignOut}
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
  content: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 16,
    gap: 14,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 30,
  },
});
