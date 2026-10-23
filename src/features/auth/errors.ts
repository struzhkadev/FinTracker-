/**
 * Firebase отдаёт коды ошибок в виде `auth/email-already-in-use` (иногда без
 * префикса), а показывать пользователю нужно человеческий текст на его языке.
 *
 * Здесь только соответствие «код → ключ перевода»: сами формулировки лежат
 * в словарях (src/i18n), поэтому ошибки локализованы так же, как интерфейс.
 */
import { translate, type TranslationKey } from '@/i18n';
import type { Language } from '@/i18n/types';

const CODE_TO_KEY: Record<string, TranslationKey> = {
  'email-already-in-use': 'errors.emailInUse',
  'invalid-email': 'errors.invalidEmail',
  'missing-email': 'errors.emailRequired',
  'weak-password': 'errors.weakPassword',
  'missing-password': 'errors.passwordRequired',
  // Firebase намеренно не уточняет, что именно неверно, — и мы не подсказываем.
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
  // Самая частая ошибка при входе через Google на адрес, занятый паролем.
  'account-exists-with-different-credential': 'errors.accountExists',
  'credential-already-in-use': 'errors.credentialInUse',
  'email-change-needs-verification': 'errors.emailChangeNeedsVerification',
  'play-services-not-available': 'errors.playServicesMissing',
  'provider-already-linked': 'errors.providerAlreadyLinked',
  'no-current-user': 'errors.noCurrentUser',
  'cancelled': 'errors.cancelled',
};

/** Язык по умолчанию — русский: непереведённые экраны пока не передают свой. */
export function toAuthErrorMessage(cause: unknown, language: Language = 'ru'): string {
  if (cause !== null && typeof cause === 'object' && 'code' in cause) {
    const raw = String((cause as { code?: unknown }).code ?? '');
    const key = CODE_TO_KEY[raw.replace(/^auth\//, '')];
    if (key) return translate(language, key);
  }

  // Неизвестный код: текст Firebase полезнее общей фразы, он хотя бы описывает
  // причину. Перевести его нельзя — он приходит с сервера на английском.
  if (cause instanceof Error && cause.message) {
    return cause.message;
  }

  return translate(language, 'errors.unknown');
}
