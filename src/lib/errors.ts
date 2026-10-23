/**
 * Человеческие тексты ошибок записи.
 *
 * Firebase отдаёт коды вида `firestore/permission-denied` и английские
 * сообщения. Показывать их пользователю нельзя: он не понимает, что делать.
 * Здесь один словарь на всё приложение — экраны и слушатели берут текст отсюда.
 *
 * Язык берём из настроек в момент показа (`translateNow`): модуль не компонент,
 * но пользователь уже выбрал язык, и ошибка должна прийти на нём.
 */
import { translateNow, type TranslationKey } from '@/i18n';
import { reportSyncError } from '@/store/sync-error-store';

/** Код Firebase → ключ текста. */
const MESSAGE_KEYS: Record<string, TranslationKey> = {
  'permission-denied': 'errors.permissionDenied',
  unauthenticated: 'errors.noCurrentUser',
  unavailable: 'errors.unavailable',
  'failed-precondition': 'errors.failedPrecondition',
  'invalid-argument': 'errors.failedPrecondition',
  'resource-exhausted': 'errors.resourceExhausted',
  'deadline-exceeded': 'errors.deadlineExceeded',
};

/** Достаёт код Firebase из ошибки и подбирает текст. */
export function toUserMessage(cause: unknown, fallback: string): string {
  if (cause !== null && typeof cause === 'object' && 'code' in cause) {
    const raw = String((cause as { code?: unknown }).code ?? '');
    // Код может прийти как `firestore/permission-denied` или просто `permission-denied`.
    const code = raw.replace(/^[a-z-]+\//, '');
    const key = MESSAGE_KEYS[code];
    if (key) return translateNow(key);
  }

  return fallback;
}

/**
 * Обработчик ошибки подписки на коллекцию.
 *
 * Без него `onSnapshot` молчит: экран показывает «данных нет» вместо того, чтобы
 * сказать, что данные не загрузились. Ошибка уходит в общий канал, а диалог
 * рисует layout группы (app) — он переживает смену экранов.
 */
export function reportLoadFailure(
  what: TranslationKey,
): (error: unknown) => void {
  return (error: unknown) => {
    reportSyncError(
      translateNow('errors.loadFailed', { what: translateNow(what) }),
    );
  };
}
