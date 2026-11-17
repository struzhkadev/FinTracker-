import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import pageGradient from '../../../assets/ui/page-gradient.png';
import { BackButton } from '@/components/back-button';
import { TextField } from '@/components/text-field';
import { signUpWithEmail } from '@/features/auth/email-password';
import { toAuthErrorMessage } from '@/features/auth/errors';
import { goBackOrHome } from '@/lib/navigation';
import { useTranslation } from '@/i18n';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

export default function SignUpScreen() {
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
    <ImageBackground source={pageGradient} style={styles.flex} resizeMode="stretch">
      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <BackButton onPress={() => goBackOrHome(router)} label={t('common.back')} />
            <Text style={styles.title}>{t('signUp.title')}</Text>
          </View>
          <Text style={styles.subtitle}>{t('signUp.subtitle')}</Text>

          <View style={styles.card}>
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
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isSubmitting }}
              disabled={isSubmitting}
              onPress={handleSubmit}
              style={({ pressed }) => [
                styles.primary,
                isSubmitting && styles.disabled,
                pressed && styles.pressed,
              ]}>
              {isSubmitting ? (
                <ActivityIndicator color={design.surface} />
              ) : (
                <Text style={styles.primaryLabel}>{t('signUp.submit')}</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>{t('signUp.hasAccount')}</Text>
            <Pressable
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={() => goBackOrHome(router)}>
              <Text style={styles.link}>{t('signUp.signIn')}</Text>
            </Pressable>
          </View>
        </ScrollView>
        </KeyboardAvoidingView>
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
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 24,
  },
  subtitle: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    gap: 14,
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
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.85,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 'auto',
  },
  footerText: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  link: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
});
