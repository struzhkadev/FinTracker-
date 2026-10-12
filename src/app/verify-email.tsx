import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { reloadUser, resendVerificationEmail } from '@/features/auth/email-password';
import { toAuthErrorMessage } from '@/features/auth/errors';
import { signOut } from '@/features/auth/google-sign-in';
import { useAuthStore } from '@/store/auth-store';
import { spacing, useTheme } from '@/theme';

/** Как часто перечитывать пользователя, пока он ходит в почту. */
const POLL_INTERVAL_MS = 5000;

/** Firebase ограничивает частоту писем, поэтому повтор — не раньше чем через минуту. */
const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyEmailScreen() {
  const theme = useTheme();
  const user = useAuthStore((state) => state.user);
  const setSession = useAuthStore((state) => state.setSession);

  const [isChecking, setIsChecking] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const email = user?.email ?? '';

  // Пользователь уходит в почту и возвращается — статус проверяем сами,
  // чтобы ему не приходилось нажимать кнопку. Если почта подтверждена,
  // setSession переключит статус, и корневой layout уведёт в приложение.
  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    const timer = setInterval(() => {
      void (async () => {
        try {
          await reloadUser(user);
          if (!cancelled && user.emailVerified) {
            setSession(user);
          }
        } catch {
          // Нет сети — попробуем на следующем тике.
        }
      })();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user, setSession]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function handleCheck() {
    if (!user || isChecking) return;

    setIsChecking(true);
    setError(null);
    setMessage(null);
    try {
      await reloadUser(user);
      if (user.emailVerified) {
        setSession(user);
      } else {
        setMessage('Почта пока не подтверждена. Откройте письмо и перейдите по ссылке.');
      }
    } catch (cause) {
      setError(toAuthErrorMessage(cause));
    } finally {
      setIsChecking(false);
    }
  }

  async function handleResend() {
    if (!user || isResending || cooldown > 0) return;

    setIsResending(true);
    setError(null);
    setMessage(null);
    try {
      await resendVerificationEmail(user);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setMessage('Письмо отправлено повторно. Проверьте входящие и папку «Спам».');
    } catch (cause) {
      setError(toAuthErrorMessage(cause));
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

          <Text style={[styles.title, { color: theme.text }]}>Подтвердите почту</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Мы отправили письмо со ссылкой на{' '}
            <Text style={[styles.email, { color: theme.text }]}>{email || 'вашу почту'}</Text>. Откройте
            его и перейдите по ссылке — экран обновится автоматически.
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

          <Button label="Я подтвердил почту" loading={isChecking} onPress={handleCheck} />

          <Button
            label={
              cooldown > 0
                ? `Отправить письмо ещё раз (${cooldown} с)`
                : 'Отправить письмо ещё раз'
            }
            variant="outline"
            loading={isResending}
            disabled={cooldown > 0}
            onPress={handleResend}
          />

          <Text style={[styles.hint, { color: theme.textMuted }]}>
            Письма нет? Проверьте папку «Спам». Ссылка действует ограниченное время — если она
            устарела, отправьте письмо повторно.
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            void signOut();
          }}
          style={styles.footer}>
          <Text style={[styles.link, { color: theme.primary }]}>Войти под другим аккаунтом</Text>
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
