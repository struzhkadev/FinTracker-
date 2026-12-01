import { translate, type TranslationKey } from '@/i18n';
import type { Language } from '@/i18n/types';

const CODE_TO_KEY: Record<string, TranslationKey> = {
  'email-already-in-use': 'errors.emailInUse',
  'invalid-email': 'errors.invalidEmail',
  'missing-email': 'errors.emailRequired',
  'weak-password': 'errors.weakPassword',
  'missing-password': 'errors.passwordRequired',
  'invalid-credential': 'errors.invalidCredential',
  'invalid-login-credentials': 'errors.invalidCredential',
  'user-not-found': 'errors.invalidCredential',
  'wrong-password': 'errors.invalidCredential',
  'user-disabled': 'errors.userDisabled',
  'too-many-requests': 'errors.tooManyRequests',
  'network-request-failed': 'errors.network',
  'operation-not-allowed': 'errors.providerDisabled',
  'requires-recent-login': 'errors.recentLogin',
  'internal-error': 'errors.internal',
  'account-exists-with-different-credential': 'errors.accountExists',
  'credential-already-in-use': 'errors.credentialInUse',
  'email-change-needs-verification': 'errors.emailChangeNeedsVerification',
  'play-services-not-available': 'errors.playServicesMissing',
  'provider-already-linked': 'errors.providerAlreadyLinked',
  'no-current-user': 'errors.noCurrentUser',
  'cancelled': 'errors.cancelled',
  'google-client-id-missing': 'errors.googleSignInFailed',
  '10': 'errors.googleDeveloperError',
  'DEVELOPER_ERROR': 'errors.googleDeveloperError',
  '12500': 'errors.googleSignInFailedDetails',
  'SIGN_IN_FAILED': 'errors.googleSignInFailedDetails',
  'SIGN_IN_CANCELLED': 'errors.cancelled',
  '16': 'errors.cancelled',
  'PLAY_SERVICES_NOT_AVAILABLE': 'errors.playServicesMissing',
};

export function toAuthErrorMessage(cause: unknown, language: Language = 'ru'): string {
  if (cause !== null && typeof cause === 'object') {
    if ('code' in cause) {
      const raw = String((cause as { code?: unknown }).code ?? '');
      const key = CODE_TO_KEY[raw.replace(/^auth\//, '')];
      if (key) return translate(language, key);
    }

    const message =
      cause instanceof Error ? cause.message : String((cause as { message?: unknown }).message ?? '');
    if (/DEVELOPER_ERROR|code 10\b|^10:/.test(message)) {
      return translate(language, 'errors.googleDeveloperError');
    }
    if (/SIGN_IN_FAILED|code 12500\b|^12500:/.test(message)) {
      return translate(language, 'errors.googleSignInFailedDetails');
    }
    if (/SIGN_IN_CANCELLED|cancelled|canceled/i.test(message)) {
      return translate(language, 'errors.cancelled');
    }
  }

  if (__DEV__ && cause) {
    console.warn('[auth] Unmapped auth error:', cause);
  }

  return translate(language, 'errors.unknown');
}
