import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { reloadUser, resendVerificationEmail } from '@/features/auth/email-password';
import { toAuthErrorMessage } from '@/features/auth/errors';
import { signOut } from '@/features/auth/google-sign-in';
import { useTranslation } from '@/i18n';
import { useAuthStore } from '@/store/auth-store';
import { spacing, useTheme } from '@/theme';

/** Как часто перечитывать пользователя, пока он ходит в почту. */
const POLL_INTERVAL_MS = 5000;

/** После стольких неудачных попыток подряд сообщаем о проблемах со связью. */
const FAILURES_BEFORE_NOTICE = 3;

/** Firebase ограничивает частоту писем, поэтому повтор — не раньше чем через минуту. */
const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyEmailScreen() {
  const theme = useTheme();
  const { t, language } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const setSession = useAuthStore((state) => state.setSession);

  const [isChecking, setIsChecking] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [failures, setFailures] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const email = user?.email ?? '';

  const checkVerification = useCallback(
    async (options?: { manual?: boolean }) => {
      const manual = options?.manual ?? false;
      if (manual) {
        setIsChecking(true);
        setError(null);
        setMessage(null);
      }

      try {
        const fresh = await reloadUser();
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
        if (manual) {
          setError(toAuthErrorMessage(cause, language));
        } else {
          setFailures((value) => value + 1);
        }
      } finally {
        if (manual) setIsChecking(false);
      }
    },
    [setSession, t, language],
  );

  // Пользователь уходит в почту и возвращается — статус проверяем сами,
  // чтобы ему не приходилось нажимать кнопку.
  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    const timer = setInterval(() => {
      if (!cancelled) void checkVerification();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user, checkVerification]);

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
    <Screen contentStyle={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={[styles.badge, { backgroundColor: theme.primary }]}>
            <Text style={[styles.badgeText, { color: theme.onPrimary }]}>@</Text>
          </View>

          <Text style={[styles.title, { color: theme.text }]}>{t('verify.title')}</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {t('verify.subtitle', { email: email || t('verify.emailFallback') })}
          </Text>
        </View>

        <View style={styles.actions}>
          {error ? (
            <Text style={[styles.message, { color: theme.danger }]} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}

          {message ? (
            <Text
              style={[styles.message, { color: theme.success }]}
              accessibilityLiveRegion="polite">
              {message}
            </Text>
          ) : null}

          {failures >= FAILURES_BEFORE_NOTICE ? (
            <Text style={[styles.message, { color: theme.danger }]} accessibilityLiveRegion="polite">
              {t('verify.offline')}
            </Text>
          ) : null}

          <Button
            label={t('verify.check')}
            loading={isChecking}
            onPress={() => {
              void checkVerification({ manual: true });
            }}
          />

          <Button
            label={
              cooldown > 0
                ? t('verify.resendCooldown', { seconds: cooldown })
                : t('verify.resend')
            }
            variant="outline"
            loading={isResending}
            disabled={cooldown > 0}
            onPress={handleResend}
          />

          <Text style={[styles.hint, { color: theme.textMuted }]}>{t('verify.hint')}</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            void signOut();
          }}
          style={styles.footer}>
          <Text style={[styles.link, { color: theme.primary }]}>{t('verify.signOut')}</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xl,
  },
  badge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  badgeText: {
    fontSize: 30,
    fontWeight: '700',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
  },
  email: {
    fontWeight: '600',
  },
  actions: {
    gap: spacing.md,
  },
  message: {
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
  hint: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  footer: {
    alignSelf: 'center',
  },
  link: {
    fontSize: 14,
    fontWeight: '600',
  },
});
