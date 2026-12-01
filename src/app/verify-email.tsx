import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import pageGradient from '@/assets/ui/page-gradient.png';
import { Button } from '@/components/button';
import { reloadUser, resendVerificationEmail } from '@/features/auth/email-password';
import { toAuthErrorMessage } from '@/features/auth/errors';
import { signOut } from '@/features/auth/sign-out';
import { useTranslation } from '@/i18n';
import { useAuthStore } from '@/store/auth-store';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

const POLL_INTERVAL_MS = 5000;

const FAILURES_BEFORE_NOTICE = 3;

const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyEmailScreen() {
  const { t, language } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const setSession = useAuthStore((state) => state.setSession);

  const [isChecking, setIsChecking] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [failures, setFailures] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isMounted = useRef(true);
  const isCheckingRef = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const email = user?.email ?? '';
  const uid = user?.uid ?? null;

  const checkVerification = useCallback(
    async (options?: { manual?: boolean }) => {
      // Guard against overlapping reloadUser() polls on slow networks.
      if (isCheckingRef.current) return;
      isCheckingRef.current = true;

      const manual = options?.manual ?? false;
      if (manual) {
        setIsChecking(true);
        setError(null);
        setMessage(null);
      }

      try {
        const fresh = await reloadUser();
        if (!isMounted.current) return;
        setFailures(0);

        if (!fresh) return;
        if (fresh.emailVerified) {
          setSession(fresh);
          return;
        }
        if (manual) {
          setMessage(t('verify.notVerified'));
        }
      } catch (cause) {
        if (!isMounted.current) return;
        if (manual) {
          setError(toAuthErrorMessage(cause, language));
        } else {
          setFailures((value) => value + 1);
        }
      } finally {
        isCheckingRef.current = false;
        if (manual && isMounted.current) setIsChecking(false);
      }
    },
    [setSession, t, language],
  );

  useEffect(() => {
    if (!uid) return;

    let cancelled = false;
    const timer = setInterval(() => {
      if (cancelled) return;
      if (AppState.currentState !== 'active') return;
      void checkVerification();
    }, POLL_INTERVAL_MS);

    const appStateSubscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void checkVerification();
      }
    });

    return () => {
      cancelled = true;
      clearInterval(timer);
      appStateSubscription.remove();
    };
  }, [uid, checkVerification]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function handleResend() {
    if (isResending || cooldown > 0) return;

    setIsResending(true);
    setError(null);
    setMessage(null);
    try {
      await resendVerificationEmail();
      if (!isMounted.current) return;
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setMessage(t('verify.resent'));
    } catch (cause) {
      if (!isMounted.current) return;
      setError(toAuthErrorMessage(cause, language));
    } finally {
      if (isMounted.current) setIsResending(false);
    }
  }

  return (
    <ImageBackground source={pageGradient} style={styles.flex} resizeMode="stretch">
      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>@</Text>
            </View>

            <Text style={styles.title}>{t('verify.title')}</Text>
            <Text style={styles.subtitle}>
              {t('verify.subtitle', { email: email || t('verify.emailFallback') })}
            </Text>
          </View>

          <View style={styles.card}>
            {error ? (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}

            {message ? (
              <Text style={styles.success} accessibilityLiveRegion="polite">
                {message}
              </Text>
            ) : null}

            {failures >= FAILURES_BEFORE_NOTICE ? (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {t('verify.offline')}
              </Text>
            ) : null}

            <Button
              label={t('verify.check')}
              onPress={() => {
                void checkVerification({ manual: true });
              }}
              loading={isChecking}
              disabled={isChecking}
            />

            <Button
              variant="outline"
              label={
                cooldown > 0
                  ? t('verify.resendCooldown', { seconds: cooldown })
                  : t('verify.resend')
              }
              onPress={handleResend}
              loading={isResending}
              disabled={cooldown > 0 || isResending}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void signOut().catch((cause) => {
                if (!isMounted.current) return;
                setError(toAuthErrorMessage(cause, language));
              });
            }}
            style={styles.footer}>
            <Text style={styles.link}>{t('verify.signOut')}</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    gap: 20,
    paddingHorizontal: 18,
    paddingTop: 32,
    paddingBottom: 20,
  },
  hero: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 24,
  },
  logo: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderRadius: 24,
    backgroundColor: design.card,
    ...cardShadow,
  },
  logoText: {
    color: design.surface,
    fontFamily: fonts.bold,
    fontSize: 30,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 26,
    textAlign: 'center',
  },
  subtitle: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
  },
  card: {
    gap: 14,
    marginTop: 26,
    padding: 18,
    borderRadius: 24,
    backgroundColor: design.surface,
    ...cardShadow,
  },
  error: {
    color: design.red,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  success: {
    color: design.green,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  footer: {
    alignSelf: 'center',
    marginTop: 'auto',
  },
  link: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
});
