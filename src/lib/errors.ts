import { translateNow, type TranslationKey } from '@/i18n';
import { reportSyncError } from '@/store/sync-error-store';

const MESSAGE_KEYS: Record<string, TranslationKey> = {
  'permission-denied': 'errors.permissionDenied',
  unauthenticated: 'errors.noCurrentUser',
  unavailable: 'errors.unavailable',
  'failed-precondition': 'errors.failedPrecondition',
  'invalid-argument': 'errors.failedPrecondition',
  'resource-exhausted': 'errors.resourceExhausted',
  'deadline-exceeded': 'errors.deadlineExceeded',
};

export function toUserMessage(cause: unknown, fallback: string): string {
  if (cause !== null && typeof cause === 'object' && 'code' in cause) {
    const raw = String((cause as { code?: unknown }).code ?? '');
    const code = raw.replace(/^[a-z-]+\//, '');
    const key = MESSAGE_KEYS[code];
    if (key) return translateNow(key);
  }

  return fallback;
}

export function reportLoadFailure(
  what: TranslationKey,
): (error: unknown) => void {
  return (error: unknown) => {
    const fallback = translateNow('errors.loadFailed', { what: translateNow(what) });
    reportSyncError(toUserMessage(error, fallback));
  };
}
