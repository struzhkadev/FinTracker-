/**
 * Человеческие тексты ошибок записи.
 *
 * Firebase отдаёт коды вида `firestore/permission-denied` и английские
 * сообщения. Показывать их пользователю нельзя: он не понимает, что делать.
 * Здесь один словарь на всё приложение — экраны и слушатели берут текст отсюда.
 */
import { reportSyncError } from '@/store/sync-error-store';

const MESSAGES: Record<string, string> = {
  'permission-denied':
    'Сервер отклонил запись: значения не прошли проверку. Проверьте сумму и длину названий.',
  unauthenticated: 'Сессия истекла. Войдите заново.',
  unavailable: 'Нет связи с сервером. Запись уйдёт в облако, когда появится сеть.',
  'failed-precondition': 'Сервер не принял запись: проверьте значения полей.',
  'invalid-argument': 'Сервер не принял запись: проверьте значения полей.',
  'resource-exhausted': 'Превышен лимит запросов. Попробуйте позже.',
  'deadline-exceeded': 'Сервер долго не отвечает. Попробуйте ещё раз.',
};

/** Достаёт код Firebase из ошибки и подбирает текст. */
export function toUserMessage(cause: unknown, fallback: string): string {
  if (cause !== null && typeof cause === 'object' && 'code' in cause) {
    const raw = String((cause as { code?: unknown }).code ?? '');
    // Код может прийти как `firestore/permission-denied` или просто `permission-denied`.
    const code = raw.replace(/^[a-z-]+\//, '');
    const known = MESSAGES[code];
    if (known) return known;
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
export function reportLoadFailure(what: string): (error: unknown) => void {
  return (error: unknown) => {
    reportSyncError(toUserMessage(error, `Не удалось загрузить ${what}.`));
  };
}
