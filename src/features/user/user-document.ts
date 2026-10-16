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

import { db } from '@/lib/firebase';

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
    createdAt: data.createdAt,
  };
}

/** Создаёт документ при первом входе. Повторные входы ничего не меняют. */
export async function ensureUserDocument(user: User): Promise<void> {
  const ref = doc(db, USERS_COLLECTION, user.uid);
  const snapshot = await getDoc(ref);
  if (snapshot.exists()) return;

  await setDoc(ref, {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    currency: 'BYN',
    monthlyIncome: null,
    currentBalance: null,
    onboardingCompleted: false,
    createdAt: serverTimestamp(),
  });
}

/**
 * Подписка на документ пользователя. Firestore сразу отдаёт локальную копию
 * (`fromCache: true`), а затем — серверную, поэтому экран не «мигает» пустотой
 * даже без интернета.
 */
export function subscribeToUserProfile(
  uid: string,
  listener: (snapshot: UserProfileSnapshot) => void,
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
