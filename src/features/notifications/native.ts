/**
 * Ленивый доступ к `expo-notifications`.
 *
 * Модуль нативный: если клиент собран без него (старый APK, чужое устройство,
 * разработчик не пересобрал приложение после `npm install`), обычный `import`
 * роняет всё приложение на старте. Поэтому модуль подключается по требованию —
 * без него приложение работает как раньше, просто без напоминаний.
 */
import type * as ExpoNotifications from 'expo-notifications';

export type NotificationsModule = typeof ExpoNotifications;

let cached: NotificationsModule | null | undefined;

export function getNotificationsModule(): NotificationsModule | null {
  if (cached !== undefined) return cached;

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cached = require('expo-notifications') as NotificationsModule;
  } catch {
    cached = null;
  }

  return cached;
}
