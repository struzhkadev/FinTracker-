import { Platform } from 'react-native';

import { translateNow } from '@/i18n';
import { toIsoDate } from '@/lib/date';
import { mmkv } from '@/lib/storage';

import { getNotificationsModule } from './native';
import type { PlannedNotification } from './plan';

const CHANNEL_ID = 'reminders';
const MAX_SENT_AGE_MS = 60 * 24 * 60 * 60 * 1000;

function sentPrefix(uid: string): string {
  return `notif.${uid}.sent.`;
}

function scheduledPrefix(uid: string): string {
  return `notif.${uid}.id.`;
}

function lastDayKey(uid: string): string {
  return `notif.${uid}.lastDay`;
}

function pendingSeenPrefix(uid: string): string {
  return `notif.${uid}.pendingSeen.`;
}

let syncQueue: Promise<void> = Promise.resolve();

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

async function getPermissionGranted(): Promise<boolean> {
  const notifications = getNotificationsModule();
  if (!notifications) return false;

  const status = await notifications.getPermissionsAsync();
  return status.granted;
}

export async function ensurePermission(): Promise<
  { granted: true } | { granted: false; canAskAgain: boolean }
> {
  const notifications = getNotificationsModule();
  if (!notifications) return { granted: false, canAskAgain: false };

  const current = await notifications.getPermissionsAsync();
  if (current.granted) return { granted: true };
  if (!current.canAskAgain) return { granted: false, canAskAgain: false };

  // Create Android notification channel before requesting permissions on Android 13+.
  await ensureChannel();
  const asked = await notifications.requestPermissionsAsync();
  return asked.granted
    ? { granted: true }
    : { granted: false, canAskAgain: asked.canAskAgain };
}

export function isNotificationSent(uid: string, marker: string): boolean {
  return Boolean(mmkv.getString(sentPrefix(uid) + marker));
}

function markSent(uid: string, marker: string, now: Date): void {
  mmkv.set(sentPrefix(uid) + marker, String(now.getTime()));
}

export function getOrSetPendingFirstSeen(uid: string, id: string, now: Date): Date {
  const key = pendingSeenPrefix(uid) + id;
  const raw = mmkv.getString(key);
  if (raw) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) return new Date(parsed);
  }
  mmkv.set(key, String(now.getTime()));
  return now;
}

export function prunePendingSeen(uid: string, activePendingIds: Set<string>): void {
  const prefix = pendingSeenPrefix(uid);
  for (const key of mmkv.getAllKeys()) {
    if (!key.startsWith(prefix)) continue;
    const id = key.slice(prefix.length);
    if (!activePendingIds.has(id)) {
      mmkv.remove(key);
    }
  }
}

function pruneOldSentMarkers(uid: string, now: Date): void {
  const prefix = sentPrefix(uid);
  const cutoff = now.getTime() - MAX_SENT_AGE_MS;
  for (const key of mmkv.getAllKeys()) {
    if (!key.startsWith(prefix)) continue;
    const raw = mmkv.getString(key);
    const ts = Number(raw);
    if (Number.isFinite(ts) && ts < cutoff) {
      mmkv.remove(key);
    }
  }
}

function parseScheduledRecord(raw: string | undefined): { id: string; whenMs: number | null } {
  if (!raw) return { id: '', whenMs: null };
  const sep = raw.lastIndexOf('|');
  if (sep === -1) return { id: raw, whenMs: null };
  const ts = Number(raw.slice(sep + 1));
  return { id: raw.slice(0, sep), whenMs: Number.isFinite(ts) ? ts : null };
}

async function deliver(uid: string, planned: PlannedNotification, now: Date): Promise<void> {
  const notifications = getNotificationsModule();
  if (!notifications) return;

  if (planned.when) {
    const key = scheduledPrefix(uid) + planned.marker;
    const prev = parseScheduledRecord(mmkv.getString(key));
    if (prev.id && prev.whenMs === planned.when.getTime()) {
      return;
    }
    if (prev.id) {
      await notifications.cancelScheduledNotificationAsync(prev.id).catch(() => undefined);
      mmkv.remove(key);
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

    mmkv.set(key, `${id}|${planned.when.getTime()}`);
    return;
  }

  await notifications.scheduleNotificationAsync({
    content: {
      title: planned.title,
      body: planned.body,
      sound: 'default',
      data: { target: planned.target },
    },
    // Explicit channelId trigger ensures Android uses the configured channel instead of a silent default.
    trigger: { channelId: CHANNEL_ID },
  });

  markSent(uid, planned.marker, now);
  mmkv.set(lastDayKey(uid), toIsoDate(now));
}

async function runSyncNotifications(uid: string, planned: PlannedNotification[]): Promise<void> {
  if (!(await getPermissionGranted())) return;

  await ensureChannel();

  const notifications = getNotificationsModule();
  if (!notifications) return;

  const now = new Date();
  pruneOldSentMarkers(uid, now);

  const prefix = scheduledPrefix(uid);
  const desired = new Set(planned.map((item) => item.marker));

  for (const key of mmkv.getAllKeys()) {
    if (!key.startsWith(prefix)) continue;

    const marker = key.slice(prefix.length);
    if (desired.has(marker)) continue;

    const { id } = parseScheduledRecord(mmkv.getString(key));
    if (id) await notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
    mmkv.remove(key);
  }

  for (const item of planned) {
    if (item.when === null) continue;

    try {
      await deliver(uid, item, now);
    } catch {
    }
  }

  const today = toIsoDate(now);
  let immediateAlreadyShown = mmkv.getString(lastDayKey(uid)) === today;

  const immediates = planned
    .filter((item) => item.when === null)
    .sort((left, right) => left.priority - right.priority);

  for (const item of immediates) {
    if (immediateAlreadyShown) break;
    if (isNotificationSent(uid, item.marker)) continue;

    try {
      await deliver(uid, item, now);
      immediateAlreadyShown = true;
    } catch {
    }
  }
}

export function syncNotifications(uid: string, planned: PlannedNotification[]): Promise<void> {
  syncQueue = syncQueue
    .then(() => runSyncNotifications(uid, planned))
    .catch(() => undefined);
  return syncQueue;
}

export async function cancelScheduledNotifications(uid?: string): Promise<void> {
  const notifications = getNotificationsModule();

  if (uid) {
    const prefix = scheduledPrefix(uid);
    for (const key of mmkv.getAllKeys()) {
      if (!key.startsWith(prefix)) continue;
      const { id } = parseScheduledRecord(mmkv.getString(key));
      if (id && notifications) {
        await notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
      }
      mmkv.remove(key);
    }
    return;
  }

  if (notifications) {
    await notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
  }
  for (const key of mmkv.getAllKeys()) {
    if (/^notif\..*\.id\./.test(key) || key.startsWith('notif.id.')) {
      mmkv.remove(key);
    }
  }
}
