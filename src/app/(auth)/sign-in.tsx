import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { signInWithGoogle } from '@/features/auth/google-sign-in';
import { env } from '@/lib/env';
import { radius, spacing, useTheme } from '@/theme';

export default function SignInScreen() {
  const theme = useTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isConfigMissing = env.googleWebClientId.length === 0;

  async function handleSignIn() {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      // Навигацию выполнит guard в корневом layout — вручную редиректить не нужно.
      await signInWithGoogle();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Не удалось войти через Google. Попробуйте ещё раз.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.hero}>
        <View style={[styles.logo, { backgroundColor: theme.primary }]}>
          <Text style={[styles.logoText, { color: theme.onPrimary }]}>FT</Text>
        </View>
        <Text style={[styles.title, { color: theme.text }]}>FinTracker</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Подписки, расходы и цели — в одном месте
        </Text>
      </View>

      <View style={styles.actions}>
        {isConfigMissing ? (
          <View style={[styles.notice, { backgroundColor: theme.surface, borderColor: theme.danger }]}>
            <Text style={[styles.noticeTitle, { color: theme.danger }]}>
              Проект ещё не подключён к Firebase
            </Text>
            <Text style={[styles.noticeText, { color: theme.textMuted }]}>
              Заполните `.env` по образцу `.env.example` и добавьте `google-services.json` —
              пошаговая инструкция в docs/00-setup-windows.md.
            </Text>
          </View>
        ) : null}

        {error ? (
          <Text style={[styles.error, { color: theme.danger }]} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}

        <Button
          label="Войти через Google"
          loading={isSubmitting}
          disabled={isConfigMissing}
          onPress={handleSignIn}
        />

        <Text style={[styles.legal, { color: theme.textMuted }]}>
          Продолжая, вы соглашаетесь с условиями использования и политикой конфиденциальности.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: 'space-between',
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  logoText: {
    fontSize: 26,
    fontWeight: '700',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
  },
  actions: {
    gap: spacing.md,
  },
  notice: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  noticeText: {
    fontSize: 13,
    lineHeight: 18,
  },
  error: {
    fontSize: 14,
    textAlign: 'center',
  },
  legal: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
});
