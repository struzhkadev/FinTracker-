import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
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

import appIcon from '../../../assets/images/icon.png';
import pageGradient from '../../../assets/ui/page-gradient.png';
import { TextField } from '@/components/text-field';
import { sendPasswordReset, signInWithEmail } from '@/features/auth/email-password';
import { toAuthErrorMessage } from '@/features/auth/errors';
import { signInWithGoogle } from '@/features/auth/google-sign-in';
import { useTranslation } from '@/i18n';
import { env } from '@/lib/env';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type PendingAction = 'email' | 'google' | 'reset' | null;

export default function SignInScreen() {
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
    <ImageBackground source={pageGradient} style={styles.flex} resizeMode="stretch">
      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            {/* Иконка приложения — тот же файл, что пойдёт в сборку APK. */}
            <Image source={appIcon} style={styles.logo} resizeMode="cover" />
            <Text style={styles.title}>FinTracker</Text>
            <Text style={styles.subtitle}>{t('signIn.tagline')}</Text>
          </View>

          <View style={styles.card}>
            {isConfigMissing ? (
              <View style={styles.notice}>
                <Text style={styles.noticeTitle}>{t('signIn.firebaseMissing.title')}</Text>
                <Text style={styles.noticeText}>{t('signIn.firebaseMissing.text')}</Text>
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
              <Text style={styles.link}>
                {pending === 'reset' ? t('signIn.forgotPending') : t('signIn.forgot')}
              </Text>
            </Pressable>

            {error ? (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}

            {notice ? (
              <Text style={styles.success} accessibilityLiveRegion="polite">
                {notice}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isBusy }}
              disabled={isBusy}
              onPress={handleEmailSignIn}
              style={({ pressed }) => [
                styles.primary,
                isBusy && styles.disabled,
                pressed && styles.pressed,
              ]}>
              {pending === 'email' ? (
                <ActivityIndicator color={design.surface} />
              ) : (
                <Text style={styles.primaryLabel}>{t('signIn.submit')}</Text>
              )}
            </Pressable>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>{t('signIn.divider')}</Text>
              <View style={styles.dividerLine} />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isBusy || isConfigMissing }}
              disabled={isBusy || isConfigMissing}
              onPress={handleGoogleSignIn}
              style={({ pressed }) => [
                styles.secondary,
                (isBusy || isConfigMissing) && styles.disabled,
                pressed && styles.pressed,
              ]}>
              {pending === 'google' ? (
                <ActivityIndicator color={design.card} />
              ) : (
                <>
                  <MaterialCommunityIcons name="google" size={20} color="#4285F4" />
                  <Text style={styles.secondaryLabel}>{t('signIn.google')}</Text>
                </>
              )}
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>{t('signIn.noAccount')}</Text>
            <Pressable
              accessibilityRole="button"
              disabled={isBusy}
              onPress={() => router.push('/sign-up')}>
              <Text style={styles.link}>{t('signIn.createAccount')}</Text>
            </Pressable>
          </View>

          <Text style={styles.legal}>{t('signIn.legal')}</Text>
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
    justifyContent: 'space-between',
    gap: 20,
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 20,
  },
  hero: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 24,
  },
  logo: {
    width: 96,
    height: 96,
    marginBottom: 10,
    borderRadius: 26,
    ...cardShadow,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 30,
  },
  subtitle: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 14,
    textAlign: 'center',
  },
  card: {
    gap: 14,
    padding: 18,
    borderRadius: 24,
    backgroundColor: design.surface,
    ...cardShadow,
  },
  linkRight: {
    alignSelf: 'flex-end',
    marginTop: -6,
  },
  link: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 14,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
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
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: design.border,
  },
  dividerText: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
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
  legal: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  notice: {
    gap: 4,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: design.red,
    backgroundColor: design.redSoft,
  },
  noticeTitle: {
    color: design.red,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  noticeText: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
});
