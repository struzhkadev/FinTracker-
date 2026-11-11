/**
 * Доставка напоминаний.
 *
 * Единственное место, где работает expo-notifications. Всё остальное в
 * приложении о нативном модуле не знает — и продолжает работать, если модуля в
 * сборке нет.
 */
import { Platform } from 'react-native';

import { mmkv } from '@/lib/storage';
import { translateNow } from '@/i18n';

import { getNotificationsModule } from './native';
import type { PlannedNotification } from './plan';

const CHANNEL_ID = 'reminders';
/** Префикс ключей «уже отправлено». */
const SENT_PREFIX = 'notif.sent.';
/** Префикс ключей «запланировано, id уведомления». */
const SCHEDULED_PREFIX = 'notif.id.';
/** День, когда уже показывали мгновенное напоминание. */
const LAST_DAY_KEY = 'notif.lastDay';

/** «2026-10-19» — совпадает с форматом в plan.ts. */
function todayKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * Как показывать уведомление, когда приложение открыто.
 *
 * Без этого обработчика система молча проглатывает напоминание, если оно
 * приходит на запущенное приложение — а именно так обычно и бывает: мгновенные
 * напоминания отправляются при открытии.
 */
export function configureNotificationHandler(): void {
  const notifications = getNotificationsModule();
  if (!notifications) return;

  notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

async function ensureChannel(): Promise<void> {
  const notifications = getNotificationsModule();
  if (!notifications || Platform.OS !== 'android') return;

  await notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: translateNow('notifications.channel'),
    importance: notifications.AndroidImportance.DEFAULT,
  });
}

/** Текущее разрешение; запрашивать или уже нельзя — решает вызывающий экран. */
export async function getPermissionGranted(): Promise<boolean> {
  const notifications = getNotificationsModule();
  if (!notifications) return false;

  const status = await notifications.getPermissionsAsync();
  return status.granted;
}

/**
 * Просит разрешение на уведомления.
 *
 * `canAskAgain === false` означает, что система больше диалог не покажет:
 * тогда остаётся только экран настроек Android.
 */
export async function ensurePermission(): Promise<
  { granted: true } | { granted: false; canAskAgain: boolean }
> {
  const notifications = getNotificationsModule();
  if (!notifications) return { granted: false, canAskAgain: false };

  const current = await notifications.getPermissionsAsync();
  if (current.granted) return { granted: true };
  if (!current.canAskAgain) return { granted: false, canAskAgain: false };

  await ensureChannel();
  const asked = await notifications.requestPermissionsAsync();
  return asked.granted
    ? { granted: true }
    : { granted: false, canAskAgain: asked.canAskAgain };
}

function isSent(marker: string): boolean {
  return mmkv.getString(SENT_PREFIX + marker) === '1';
}

function markSent(marker: string): void {
  mmkv.set(SENT_PREFIX + marker, '1');
}

/**
 * Отправляет одно напоминание.
 *
 * `when === null` — сразу: событие уже произошло. Иначе назначаем на дату, а id
 * запоминаем, чтобы в следующий раз пересобрать текст с более свежими суммами.
 */
async function deliver(planned: PlannedNotification): Promise<void> {
  const notifications = getNotificationsModule();
  if (!notifications) return;

  if (planned.when) {
    const previousId = mmkv.getString(SCHEDULED_PREFIX + planned.marker);
    if (previousId) {
      // Пересобираем: суммы в тексте могли измениться.
      await notifications.cancelScheduledNotificationAsync(previousId).catch(() => undefined);
      mmkv.remove(SCHEDULED_PREFIX + planned.marker);
    }

    const id = await notifications.scheduleNotificationAsync({
      content: {
        title: planned.title,
        body: planned.body,
        sound: 'default',
        data: { target: planned.target },
      },
      trigger: {
        type: notifications.SchedulableTriggerInputTypes.DATE,
        date: planned.when,
        channelId: CHANNEL_ID,
      },
    });

    mmkv.set(SCHEDULED_PREFIX + planned.marker, id);
    return;
  }

  await notifications.scheduleNotificationAsync({
    content: {
      title: planned.title,
      body: planned.body,
      sound: 'default',
      data: { target: planned.target },
    },
    // Канал обязателен: без него мгновенное уведомление уходило в общий канал
    // Android, а не в «Напоминания» с нужной важностью и звуком.
    trigger: { channelId: CHANNEL_ID },
  });

  markSent(planned.marker);
  mmkv.set(LAST_DAY_KEY, todayKey());
}

/**
 * Показывает то, что ещё не показывали.
 *
 * Правила: одно мгновенное напоминание в день (иначе при открытии после недели
 * офлайна прилетит пачка), и ничего повторно по тому же поводу.
 */
export async function syncNotifications(planned: PlannedNotification[]): Promise<void> {
  if (!(await getPermissionGranted())) return;

  await ensureChannel();

  const notifications = getNotificationsModule();
  if (!notifications) return;

  // 1. Снимаем то, что больше не нужно: например, напоминание записать траты
  //    после того, как трата записана, или лимит после удаления расхода.
  //    Без этого уже назначенное уведомление придёт, хотя повода нет.
  const desired = new Set(planned.map((item) => item.marker));

  for (const key of mmkv.getAllKeys()) {
    if (!key.startsWith(SCHEDULED_PREFIX)) continue;

    const marker = key.slice(SCHEDULED_PREFIX.length);
    if (desired.has(marker)) continue;

    const id = mmkv.getString(key);
    if (id) await notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
    mmkv.remove(key);
  }

  // 2. Назначаем будущие: текст пересобирается при каждой синхронизации, чтобы
  //    суммы в нём были актуальными.
  for (const item of planned) {
    if (item.when === null) continue;

    try {
      await deliver(item);
    } catch {
      // Одно сломанное напоминание не должно мешать остальным.
    }
  }

  // 3. Мгновенные события — не больше одного в день, самое важное первым.
  const today = todayKey();
  // Флаг меняется по ходу цикла: иначе несколько событий сразу (списание, лимит,
  // цель) дали бы пачку уведомлений в один заход.
  let immediateAlreadyShown = mmkv.getString(LAST_DAY_KEY) === today;

  const immediates = planned
    .filter((item) => item.when === null)
    .sort((left, right) => left.priority - right.priority);

  for (const item of immediates) {
    if (immediateAlreadyShown) break;
    if (isSent(item.marker)) continue;

    try {
      await deliver(item);
      immediateAlreadyShown = true;
    } catch {
      // Одно сломанное напоминание не должно мешать остальным.
    }
  }
}

/** Снимает всё запланированное: вызывается при выключении напоминаний. */
export async function cancelScheduledNotifications(): Promise<void> {
  const notifications = getNotificationsModule();

  for (const key of mmkv.getAllKeys()) {
    if (!key.startsWith(SCHEDULED_PREFIX)) continue;

    const id = mmkv.getString(key);
    if (id && notifications) {
      await notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
    }
    mmkv.remove(key);
  }
}
