/**
 * Документ пользователя `users/{uid}` — часть контракта данных первого спринта.
 *
 * Правила: документ создаётся один раз при первом входе и больше не
 * перезаписывается (иначе повторный вход затирал бы пользовательские настройки).
 */
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from '@react-native-firebase/firestore';
import type { User } from '@react-native-firebase/auth';

import { translateNow } from '@/i18n';
import { toUserMessage } from '@/lib/errors';
import { db } from '@/lib/firebase';
import { reportSyncError } from '@/store/sync-error-store';

import {
  DEFAULT_NOTIFICATION_TOPICS,
  NO_NOTIFICATION_TOPICS,
  anyTopicEnabled,
  toNotificationTopics,
  type NotificationTopics,
} from '@/features/notifications/topics';
export const USERS_COLLECTION = 'users';

export type UserProfile = {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  currency: string;
  /** Заполняется в онбординге; null — пользователь оставил шаг пустым. */
  monthlyIncome: number | null;
  /**
   * Начальный остаток — сумма, которую пользователь ввёл в онбординге.
   *
   * Это не «текущий» баланс: поле никто не пересчитывает при добавлении трат.
   * Текущий остаток считается на экране как `currentBalance + доходы − расходы`,
   * см. `liveBalance` в src/features/balance/logic.ts.
   */
  currentBalance: number | null;
  onboardingCompleted: boolean;
  /**
   * «Присылать ли напоминания вообще» — вычисляется из разделов и хранится для
   * планировщика: он включает расписание, только если выбрано хоть что-то.
   */
  notificationsEnabled: boolean;
  /** Какие разделы напоминаний выбраны: подписки, аналитика, баланс, цели. */
  notificationTopics: NotificationTopics;
  createdAt: unknown;
};

type UserProfileSnapshot = {
  profile: UserProfile | null;
  /** true — данные отданы из локального кэша (нет сети), см. офлайн-режим Firestore. */
  fromCache: boolean;
};

function toNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function toProfile(uid: string, data: Record<string, unknown> | undefined): UserProfile | null {
  if (!data) return null;
  return {
    uid,
    email: (data.email as string | null) ?? null,
    displayName: (data.displayName as string | null) ?? null,
    photoURL: (data.photoURL as string | null) ?? null,
    currency: (data.currency as string) ?? 'BYN',
    monthlyIncome: toNullableNumber(data.monthlyIncome),
    currentBalance: toNullableNumber(data.currentBalance),
    onboardingCompleted: (data.onboardingCompleted as boolean) ?? false,
    // По умолчанию выключено: просить разрешение и слать уведомления без
    // явного согласия нельзя.
    notificationsEnabled: (data.notificationsEnabled as boolean) ?? false,
    /**
     * Разделы напоминаний.
     *
     * Если поле ещё не сохраняли, оно выводится из старого общего флага: у тех,
     * кто уже включил уведомления, остаются все разделы, а у нового профиля
     * пусто — человек сам отметит нужное, а не будет отключать лишнее.
     */
    notificationTopics: data.notificationTopics
      ? toNotificationTopics(data.notificationTopics)
      : data.notificationsEnabled === true
        ? DEFAULT_NOTIFICATION_TOPICS
        : NO_NOTIFICATION_TOPICS,
    createdAt: data.createdAt,
  };
}

/** Создаёт документ при первом входе. Повторные входы ничего не меняют. */
export async function ensureUserDocument(user: User): Promise<void> {
  const ref = doc(db, USERS_COLLECTION, user.uid);

  // Чтение может не пройти без сети и без кэша. Тогда документ создастся
  // при следующем запуске: писать вслепую нельзя — `setDoc` без merge
  // перезапишет настройки, а merge с `createdAt` отобьётся правилом.
  let snapshot;
  try {
    snapshot = await getDoc(ref);
  } catch {
    return;
  }
  if (snapshot.exists()) return;

  try {
    await setDoc(
      ref,
      {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        currency: 'BYN',
        monthlyIncome: null,
        currentBalance: null,
        onboardingCompleted: false,
        createdAt: serverTimestamp(),
      },
      // merge: если документ успело создать другое устройство, не затираем его.
      { merge: true },
    );
  } catch {
    // Документ уже создан параллельно или нет прав: не роняем вход из-за этого.
  }
}

/**
 * Подписка на документ пользователя. Firestore сразу отдаёт локальную копию
 * (`fromCache: true`), а затем — серверную, поэтому экран не «мигает» пустотой
 * даже без интернета.
 */
export function subscribeToUserProfile(
  uid: string,
  listener: (snapshot: UserProfileSnapshot) => void,
  onError?: (error: unknown) => void,
): () => void {
  return onSnapshot(
    doc(db, USERS_COLLECTION, uid),
    // Без этого флага SDK не присылает повторный снимок, если данные не изменились,
    // а сменилась только метка «отдано из кэша»: первый снимок приходит из кэша
    // (fromCache: true), и индикатор навсегда застревал в «Офлайн-режим», хотя
    // данные уже синхронизированы с сервером.
    { includeMetadataChanges: true },
    (snapshot) => {
      listener({
        profile: toProfile(uid, snapshot.data()),
        fromCache: snapshot.metadata.fromCache,
      });
    },
    // Без обработчика ошибки экран висел на индикаторе загрузки вечно:
    // главный экран ждёт именно этот первый снимок.
    onError ??
      ((error: unknown) => {
        reportSyncError(toUserMessage(error, translateNow('errors.profileFailed')));
      }),
  );
}

/**
 * Обновляет начальный остаток и месячный доход — их правят на экране «Баланс».
 *
 * Пишем оба поля одной записью: `merge` не затирает остальные настройки
 * профиля, а правила Firestore требуют неизменности `uid` и `createdAt` — при
 * частичной записи они как раз не меняются.
 *
 * `monthlyIncome: null` — это «не указан»: так значение можно и очистить.
 */
export async function updateMoneySettings(
  uid: string,
  values: { currentBalance: number; monthlyIncome: number | null },
): Promise<void> {
  await setDoc(
    doc(db, USERS_COLLECTION, uid),
    { currentBalance: values.currentBalance, monthlyIncome: values.monthlyIncome },
    { merge: true },
  );
}

/**
 * Общий флаг напоминаний.
 *
 * Отдельно от разделов почти не нужен: `updateNotificationTopics` пишет его сам.
 * Оставлен для случаев, когда надо выключить всё, не трогая выбор разделов —
 * например, при снятии разрешения в системе.
 */
export async function updateNotificationSettings(
  uid: string,
  enabled: boolean,
): Promise<void> {
  await setDoc(
    doc(db, USERS_COLLECTION, uid),
    { notificationsEnabled: enabled },
    { merge: true },
  );
}

/**
 * Разделы напоминаний.
 *
 * Пишем весь набор целиком: частичная запись вложенной карты в Firestore
 * заменяет её значение, а не сливает поля, — так проще не потерять остальные
 * переключатели.
 *
 * Той же записью обновляем `notificationsEnabled`: он нужен планировщику и
 * всегда равен «выбран хотя бы один раздел», поэтому второго источника правды
 * не появляется и рассинхрона между ними не бывает.
 */
export async function updateNotificationTopics(
  uid: string,
  topics: NotificationTopics,
): Promise<void> {
  await setDoc(
    doc(db, USERS_COLLECTION, uid),
    { notificationTopics: topics, notificationsEnabled: anyTopicEnabled(topics) },
    { merge: true },
  );
}

/**
 * Смена валюты профиля.
 *
 * Меняется только формат отображения сумм: числа в записях остаются как есть,
 * поэтому переключение не портит историю. Курсы не пересчитываем — это отдельная
 * и не всегда желаемая операция.
 */
export async function updateCurrency(uid: string, currency: string): Promise<void> {
  await setDoc(doc(db, USERS_COLLECTION, uid), { currency }, { merge: true });
}
