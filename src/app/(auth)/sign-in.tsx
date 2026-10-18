import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { sendPasswordReset, signInWithEmail } from '@/features/auth/email-password';
import { toAuthErrorMessage } from '@/features/auth/errors';
import { signInWithGoogle } from '@/features/auth/google-sign-in';
import { useTranslation } from '@/i18n';
import { env } from '@/lib/env';
import { radius, spacing, useTheme } from '@/theme';

type PendingAction = 'email' | 'google' | 'reset' | null;

export default function SignInScreen() {
  const theme = useTheme();
  const { t, language } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState<PendingAction>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isConfigMissing = env.googleWebClientId.length === 0;
  const isBusy = pending !== null;

  async function handleEmailSignIn() {
    if (isBusy) return;
    if (!email.trim() || !password) {
      setError(t('signIn.error.emptyFields'));
      return;
    }

    setPending('email');
    setError(null);
    setNotice(null);
    try {
      // Дальше навигацию выполнит guard в корневом layout:
      // подтверждённый пользователь уйдёт в (app), неподтверждённый — на verify-email.
      await signInWithEmail(email, password);
    } catch (cause) {
      setError(toAuthErrorMessage(cause, language));
    } finally {
      setPending(null);
    }
  }

  async function handleGoogleSignIn() {
    if (isBusy) return;
    setPending('google');
    setError(null);
    setNotice(null);
    try {
      await signInWithGoogle();
    } catch (cause) {
      setError(toAuthErrorMessage(cause, language));
    } finally {
      setPending(null);
    }
  }

  async function handlePasswordReset() {
    if (isBusy) return;
    if (!email.trim()) {
      setError(t('signIn.error.emailRequired'));
      return;
    }

    setPending('reset');
    setError(null);
    setNotice(null);
    try {
      await sendPasswordReset(email);
      setNotice(t('signIn.resetSent', { email: email.trim() }));
    } catch (cause) {
      setError(toAuthErrorMessage(cause, language));
    } finally {
      setPending(null);
    }
  }

  return (
    <Screen contentStyle={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <View style={[styles.logo, { backgroundColor: theme.primary }]}>
              <Text style={[styles.logoText, { color: theme.onPrimary }]}>FT</Text>
            </View>
            <Text style={[styles.title, { color: theme.text }]}>FinTracker</Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              {t('signIn.tagline')}
            </Text>
          </View>

          <View style={styles.form}>
            {isConfigMissing ? (
              <View
                style={[styles.notice, { backgroundColor: theme.surface, borderColor: theme.danger }]}>
                <Text style={[styles.noticeTitle, { color: theme.danger }]}>
                  {t('signIn.firebaseMissing.title')}
                </Text>
                <Text style={[styles.noticeText, { color: theme.textMuted }]}>
                  {t('signIn.firebaseMissing.text')}
                </Text>
              </View>
            ) : null}

            <TextField
              label={t('signIn.emailLabel')}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              editable={!isBusy}
              returnKeyType="next"
            />

            <TextField
              label={t('signIn.passwordLabel')}
              value={password}
              onChangeText={setPassword}
              placeholder={t('signIn.passwordPlaceholder')}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="current-password"
              textContentType="password"
              editable={!isBusy}
              returnKeyType="done"
              onSubmitEditing={handleEmailSignIn}
            />

            <Pressable
              accessibilityRole="button"
              disabled={isBusy}
              onPress={handlePasswordReset}
              style={styles.linkRight}>
              <Text style={[styles.link, { color: theme.primary }]}>
                {pending === 'reset' ? t('signIn.forgotPending') : t('signIn.forgot')}
              </Text>
            </Pressable>

            {error ? (
              <Text style={[styles.message, { color: theme.danger }]} accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}

            {notice ? (
              <Text
                style={[styles.message, { color: theme.success }]}
                accessibilityLiveRegion="polite">
                {notice}
              </Text>
            ) : null}

            <Button
              label={t('signIn.submit')}
              loading={pending === 'email'}
              disabled={isBusy}
              onPress={handleEmailSignIn}
            />

            <View style={styles.divider}>
              <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
              <Text style={[styles.dividerText, { color: theme.textMuted }]}>
                {t('signIn.divider')}
              </Text>
              <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
            </View>

            <Button
              label={t('signIn.google')}
              variant="outline"
              loading={pending === 'google'}
              disabled={isBusy || isConfigMissing}
              onPress={handleGoogleSignIn}
            />

            <View style={styles.footer}>
              <Text style={[styles.footerText, { color: theme.textMuted }]}>
                {t('signIn.noAccount')}
              </Text>
              <Pressable
                accessibilityRole="button"
                disabled={isBusy}
                onPress={() => router.push('/sign-up')}>
                <Text style={[styles.link, { color: theme.primary }]}>
                  {t('signIn.createAccount')}
                </Text>
              </Pressable>
            </View>
          </View>

          <Text style={[styles.legal, { color: theme.textMuted }]}>{t('signIn.legal')}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.lg,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  logoText: {
    fontSize: 24,
    fontWeight: '700',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
  form: {
    gap: spacing.md,
  },
  linkRight: {
    alignSelf: 'flex-end',
    marginTop: -spacing.sm,
  },
  link: {
    fontSize: 14,
    fontWeight: '600',
  },
  message: {
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  dividerText: {
    fontSize: 13,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
  footerText: {
    fontSize: 14,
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
  legal: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
});
