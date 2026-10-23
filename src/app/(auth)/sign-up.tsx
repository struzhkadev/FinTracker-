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
import { signUpWithEmail } from '@/features/auth/email-password';
import { toAuthErrorMessage } from '@/features/auth/errors';
import { goBackOrHome } from '@/lib/navigation';
import { useTranslation } from '@/i18n';
import { spacing, useTheme } from '@/theme';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

export default function SignUpScreen() {
  const theme = useTheme();
  const { t, language } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function validate(): string | null {
    if (!email.trim()) return t('signUp.error.emailEmpty');
    if (!EMAIL_PATTERN.test(email.trim())) return t('signUp.error.emailInvalid');
    if (password.length < MIN_PASSWORD_LENGTH) {
      return t('signUp.error.passwordShort', { count: MIN_PASSWORD_LENGTH });
    }
    if (password !== confirmPassword) return t('signUp.error.passwordMismatch');
    return null;
  }

  async function handleSubmit() {
    if (isSubmitting) return;

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await signUpWithEmail({ name, email, password });
      // Дальше роутинг переключит корневой layout: сессия есть, но почта
      // не подтверждена — пользователь попадёт на экран verify-email.
    } catch (cause) {
      setError(toAuthErrorMessage(cause, language));
    } finally {
      setIsSubmitting(false);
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
          <Pressable
            accessibilityRole="button"
            disabled={isSubmitting}
            onPress={() => goBackOrHome(router)}
            style={styles.back}>
            <Text style={[styles.link, { color: theme.primary }]}>{t('common.back')}</Text>
          </Pressable>

          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]}>{t('signUp.title')}</Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              {t('signUp.subtitle')}
            </Text>
          </View>

          <View style={styles.form}>
            <TextField
              label={t('signUp.nameLabel')}
              value={name}
              onChangeText={setName}
              placeholder={t('signUp.namePlaceholder')}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              editable={!isSubmitting}
            />

            <TextField
              label={t('signUp.emailLabel')}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              editable={!isSubmitting}
            />

            <TextField
              label={t('signUp.passwordLabel')}
              value={password}
              onChangeText={setPassword}
              placeholder={t('signUp.passwordPlaceholder', { count: MIN_PASSWORD_LENGTH })}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              editable={!isSubmitting}
            />

            <TextField
              label={t('signUp.confirmLabel')}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder={t('signUp.confirmPlaceholder')}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              editable={!isSubmitting}
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
            />

            {error ? (
              <Text style={[styles.error, { color: theme.danger }]} accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}

            <Button label={t('signUp.submit')} loading={isSubmitting} onPress={handleSubmit} />
          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: theme.textMuted }]}>
              {t('signUp.hasAccount')}
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={() => goBackOrHome(router)}>
              <Text style={[styles.link, { color: theme.primary }]}>{t('signUp.signIn')}</Text>
            </Pressable>
          </View>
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
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  back: {
    alignSelf: 'flex-start',
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  form: {
    gap: spacing.md,
  },
  error: {
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 'auto',
  },
  footerText: {
    fontSize: 14,
  },
  link: {
    fontSize: 14,
    fontWeight: '600',
  },
});
