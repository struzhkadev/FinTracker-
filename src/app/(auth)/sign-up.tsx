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
import { spacing, useTheme } from '@/theme';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

export default function SignUpScreen() {
  const theme = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function validate(): string | null {
    if (!email.trim()) return 'Введите адрес почты.';
    if (!EMAIL_PATTERN.test(email.trim())) return 'Проверьте адрес почты — он выглядит некорректно.';
    if (password.length < MIN_PASSWORD_LENGTH) {
      return `Пароль должен быть не короче ${MIN_PASSWORD_LENGTH} символов.`;
    }
    if (password !== confirmPassword) return 'Пароли не совпадают.';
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
      setError(toAuthErrorMessage(cause));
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
            <Text style={[styles.link, { color: theme.primary }]}>← Назад</Text>
          </Pressable>

          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]}>Создать аккаунт</Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              На указанную почту придёт письмо со ссылкой подтверждения.
            </Text>
          </View>

          <View style={styles.form}>
            <TextField
              label="Имя"
              value={name}
              onChangeText={setName}
              placeholder="Как к вам обращаться"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              editable={!isSubmitting}
            />

            <TextField
              label="Email"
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
              label="Пароль"
              value={password}
              onChangeText={setPassword}
              placeholder={`Минимум ${MIN_PASSWORD_LENGTH} символов`}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              editable={!isSubmitting}
            />

            <TextField
              label="Повторите пароль"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Ещё раз"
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

            <Button label="Создать аккаунт" loading={isSubmitting} onPress={handleSubmit} />
          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: theme.textMuted }]}>Уже есть аккаунт?</Text>
            <Pressable
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={() => goBackOrHome(router)}>
              <Text style={[styles.link, { color: theme.primary }]}>Войти</Text>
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
