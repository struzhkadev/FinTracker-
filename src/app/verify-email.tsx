import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import pageGradient from '../../assets/ui/page-gradient.png';
import { reloadUser, resendVerificationEmail } from '@/features/auth/email-password';
import { toAuthErrorMessage } from '@/features/auth/errors';
import { signOut } from '@/features/auth/google-sign-in';
import { useTranslation } from '@/i18n';
import { useAuthStore } from '@/store/auth-store';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

/** Как часто перечитывать пользователя, пока он ходит в почту. */
const POLL_INTERVAL_MS = 5000;

/** После стольких неудачных попыток подряд сообщаем о проблемах со связью. */
const FAILURES_BEFORE_NOTICE = 3;

/** Firebase ограничивает частоту писем, поэтому повтор — не раньше чем через минуту. */
const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyEmailScreen() {
  const { t, language } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const setSession = useAuthStore((state) => state.setSession);

  const [isChecking, setIsChecking] = useState(false);
  const [isResending, setIsResending] = useState(false);
  // Кулдаун стартует с нуля: письмо отправил экран регистрации, а не этот —
  // иначе вернувшийся через день пользователь минуту не мог запросить новое.
  const [cooldown, setCooldown] = useState(0);
  const [failures, setFailures] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** Компонент ещё жив: `reload()` может ответить после ухода с экрана. */
  const isMounted = useRef(true);
  /** Один запрос за раз: иначе медленный `reload()` копится каждые 5 секунд. */
  const isCheckingRef = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const email = user?.email ?? '';
  /** Ключ пользователя: эффект не должен зависеть от объекта `user` целиком. */
  const uid = user?.uid ?? null;

  const checkVerification = useCallback(
    async (options?: { manual?: boolean }) => {
      // Накладывать запросы нельзя: при медленной сети `reload()` висит дольше
      // интервала опроса, и каждые 5 секунд стартовал новый.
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
          // Статус станет authenticated, и корневой layout уведёт в приложение.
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

  // Пользователь уходит в почту и возвращается — статус проверяем сами,
  // чтобы ему не приходилось нажимать кнопку.
  useEffect(() => {
    if (!uid) return;

    let cancelled = false;
    const timer = setInterval(() => {
      if (cancelled) return;
      // В фоне опрос бессмысленен: пользователь ушёл в почту, и без этого
      // за 10 минут набегало около 120 запросов к Auth.
      if (AppState.currentState !== 'active') return;
      void checkVerification();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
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
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setMessage(t('verify.resent'));
    } catch (cause) {
      setError(toAuthErrorMessage(cause, language));
    } finally {
      setIsResending(false);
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

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isChecking }}
              disabled={isChecking}
              onPress={() => {
                void checkVerification({ manual: true });
              }}
              style={({ pressed }) => [
                styles.primary,
                isChecking && styles.disabled,
                pressed && styles.pressed,
              ]}>
              {isChecking ? (
                <ActivityIndicator color={design.surface} />
              ) : (
                <Text style={styles.primaryLabel}>{t('verify.check')}</Text>
              )}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: cooldown > 0 || isResending }}
              disabled={cooldown > 0 || isResending}
              onPress={handleResend}
              style={({ pressed }) => [
                styles.secondary,
                (cooldown > 0 || isResending) && styles.disabled,
                pressed && styles.pressed,
              ]}>
              {isResending ? (
                <ActivityIndicator color={design.card} />
              ) : (
                <Text style={styles.secondaryLabel}>
                  {cooldown > 0
                    ? t('verify.resendCooldown', { seconds: cooldown })
                    : t('verify.resend')}
                </Text>
              )}
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void signOut();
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
  primary: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: design.card,
  },
  primaryLabel: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  secondary: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: design.border,
    backgroundColor: design.surface,
  },
  secondaryLabel: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.85,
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
