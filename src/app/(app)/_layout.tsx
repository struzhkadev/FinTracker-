import { BlurTargetView } from 'expo-blur';
import { Slot, usePathname, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, ImageBackground, StyleSheet, View } from 'react-native';

import pageGradient from '@/assets/ui/page-gradient.png';
import { MessageDialog } from '@/components/message-dialog';
import { AppTabBar } from '@/components/tab-bar';
import { AppToast } from '@/components/toast';
import { getNotificationsModule } from '@/features/notifications/native';
import { cancelScheduledNotifications, configureNotificationHandler } from '@/features/notifications/service';
import { useNotificationScheduler } from '@/features/notifications/use-notification-scheduler';
import { OnboardingFlow } from '@/features/onboarding/onboarding-flow';
import { useSubscriptionCharges } from '@/features/subscriptions/use-subscription-charges';
import { subscribeToUserProfile } from '@/features/user/user-document';
import { useTranslation } from '@/i18n';
import { toUserMessage } from '@/lib/errors';
import { mmkv } from '@/lib/storage';
import { useAuthStore } from '@/store/auth-store';
import { useConnectionStore } from '@/store/connection-store';
import { reportSyncError, useSyncErrorStore } from '@/store/sync-error-store';
import { design } from '@/theme/design';

// Register before first render so foreground notifications are not suppressed.
configureNotificationHandler();

const TAB_ROUTES = new Set(['/', '/analytics', '/balance', '/subscriptions', '/profile']);

const HANDLED_RESPONSE_KEY = 'notif.handledResponse';

type OnboardingState = 'loading' | 'pending' | 'done' | 'error';

export default function AppLayout() {
  const { t } = useTranslation();
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const pathname = usePathname();
  const router = useRouter();
  const [onboarding, setOnboarding] = useState<OnboardingState>('loading');
  const contentRef = useRef<View | null>(null);
  const pendingTargetRef = useRef<string | null>(null);
  const isOnboardingDoneRef = useRef(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [startingBalance, setStartingBalance] = useState<number | null>(null);
  const [currency, setCurrency] = useState('BYN');
  const syncError = useSyncErrorStore((state) => state.message);
  const syncErrorTitle = useSyncErrorStore((state) => state.title);
  const dismissSyncError = useSyncErrorStore((state) => state.dismiss);
  const setOffline = useConnectionStore((state) => state.setOffline);

  const navigateToTarget = useCallback(
    (target: string) => {
      if (TAB_ROUTES.has(target)) {
        router.replace(target as Href);
        return;
      }
      router.push(target as Href);
    },
    [router],
  );

  useSubscriptionCharges(uid);

  useEffect(() => {
    if (!uid) return;

    return subscribeToUserProfile(
      uid,
      (snapshot) => {
        // Ignore empty cached snapshots so offline cold-start does not show onboarding over an existing user.
        if (snapshot.profile === null && snapshot.fromCache) return;

        setOffline(snapshot.fromCache);

        setOnboarding(snapshot.profile?.onboardingCompleted === true ? 'done' : 'pending');
        setNotificationsEnabled(snapshot.profile?.notificationsEnabled ?? false);
        setStartingBalance(snapshot.profile?.currentBalance ?? null);
        setCurrency(snapshot.profile?.currency ?? 'BYN');
      },
      (error: unknown) => {
        setOnboarding('error');
        reportSyncError(toUserMessage(error, t('home.profileFailed')));
      },
    );
  }, [uid, t, setOffline]);

  useEffect(() => {
    if (!uid || notificationsEnabled || onboarding !== 'done') return;
    void cancelScheduledNotifications(uid);
  }, [uid, notificationsEnabled, onboarding]);

  useNotificationScheduler(
    uid,
    notificationsEnabled && onboarding === 'done',
    startingBalance,
    currency,
  );

  useEffect(() => {
    isOnboardingDoneRef.current = onboarding === 'done';
    if (onboarding === 'done' && pendingTargetRef.current) {
      const target = pendingTargetRef.current;
      pendingTargetRef.current = null;
      navigateToTarget(target);
    }
  }, [onboarding, navigateToTarget]);

  useEffect(() => {
    let isActive = true;
    const notifications = getNotificationsModule();
    if (!notifications) return;

    function handleTarget(target: unknown) {
      if (typeof target !== 'string') return;
      if (!isOnboardingDoneRef.current) {
        pendingTargetRef.current = target;
        return;
      }
      navigateToTarget(target);
    }

    const subscription = notifications.addNotificationResponseReceivedListener((response) => {
      handleTarget(response.notification.request.content.data?.target);
    });

    void notifications
      .getLastNotificationResponseAsync()
      .then((response) => {
        if (!isActive || !response) return;

        // Persist handled response ID so getLastNotificationResponseAsync does not re-navigate on every launch.
        const identifier = response.notification.request.identifier;
        if (mmkv.getString(HANDLED_RESPONSE_KEY) === identifier) return;
        mmkv.set(HANDLED_RESPONSE_KEY, identifier);

        handleTarget(response.notification.request.content.data?.target);
      })
      .catch(() => undefined);

    return () => {
      isActive = false;
      subscription.remove();
    };
  }, [navigateToTarget]);

  useEffect(() => {
    // Tabs navigate via replace (no stack history); hardware back on non-home tabs returns to '/'.
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!TAB_ROUTES.has(pathname) || pathname === '/') return false;
      router.replace('/');
      return true;
    });

    return () => subscription.remove();
  }, [pathname, router]);

  const showTabBar = onboarding === 'done' || onboarding === 'error';

  return (
    <ImageBackground source={pageGradient} style={styles.root} resizeMode="stretch">
      <BlurTargetView ref={contentRef} style={styles.content}>
        <Slot />
      </BlurTargetView>

      {showTabBar ? (
        <View style={styles.tabBarLayer} pointerEvents="box-none">
          <AppTabBar blurTarget={contentRef} />
        </View>
      ) : null}

      {onboarding === 'pending' && uid ? <OnboardingFlow uid={uid} /> : null}

      <AppToast />

      <MessageDialog
        visible={syncError !== null}
        title={syncErrorTitle}
        message={syncError ?? ''}
        onClose={dismissSyncError}
      />
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  tabBarLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  root: {
    flex: 1,
    backgroundColor: design.page,
  },
  content: {
    flex: 1,
  },
});
