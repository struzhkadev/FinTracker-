import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { reloadUser, resendVerificationEmail } from '@/features/auth/email-password';
import { toAuthErrorMessage } from '@/features/auth/errors';
import { signOut } from '@/features/auth/google-sign-in';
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
          setMessage('Почта пока не подтверждена. Откройте письмо и перейдите по ссылке.');
        }
      } catch (cause) {
        if (!isMounted.current) return;
        if (manual) {
          setError(toAuthErrorMessage(cause));
        } else {
          setFailures((value) => value + 1);
        }
      } finally {
        isCheckingRef.current = false;
        if (manual && isMounted.current) setIsChecking(false);
      }
    },
    [setSession],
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

          {failures >= FAILURES_BEFORE_NOTICE ? (
            <Text style={[styles.message, { color: theme.danger }]} accessibilityLiveRegion="polite">
              Не удалось проверить статус: нет связи с Firebase. Проверьте интернет — как только
              связь появится, экран обновится сам.
            </Text>
          ) : null}

          <Button
            label="Я подтвердил почту"
            loading={isChecking}
            onPress={() => {
              void checkVerification({ manual: true });
            }}
          />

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
          <Text style={[styles.link, { color: theme.primary }]}>Выйти из аккаунта</Text>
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
