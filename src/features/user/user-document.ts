import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
} from '@react-native-firebase/firestore';
import type { User } from '@react-native-firebase/auth';

import { GOALS_COLLECTION, USERS_COLLECTION } from '@/features/finance/constants';
import { DEFAULT_CURRENCY } from '@/features/finance/currencies';
import { translateNow } from '@/i18n';
import { toUserMessage } from '@/lib/errors';
import { db } from '@/lib/firebase';
import { reportSyncError } from '@/store/sync-error-store';

export type UserProfile = {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  currency: string;
  monthlyIncome: number | null;
  currentBalance: number | null;
  onboardingCompleted: boolean;
  notificationsEnabled: boolean;
  createdAt: unknown;
};

type UserProfileSnapshot = {
  profile: UserProfile | null;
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
    currency: (data.currency as string) ?? DEFAULT_CURRENCY,
    monthlyIncome: toNullableNumber(data.monthlyIncome),
    currentBalance: toNullableNumber(data.currentBalance),
    onboardingCompleted: (data.onboardingCompleted as boolean) ?? false,
    notificationsEnabled: (data.notificationsEnabled as boolean) ?? false,
    createdAt: data.createdAt,
  };
}

export async function ensureUserDocument(user: User): Promise<void> {
  const ref = doc(db, USERS_COLLECTION, user.uid);

  let snapshot;
  try {
    snapshot = await getDoc(ref);
  } catch {
    return;
  }

  if (snapshot.exists()) {
    const data = snapshot.data();
    if (!data?.createdAt) {
      try {
        await setDoc(ref, { uid: user.uid, createdAt: serverTimestamp() }, { merge: true });
      } catch {
      }
    }
    return;
  }

  try {
    await setDoc(
      ref,
      {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        currency: DEFAULT_CURRENCY,
        monthlyIncome: null,
        currentBalance: null,
        onboardingCompleted: false,
        createdAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch {
  }
}

export function subscribeToUserProfile(
  uid: string,
  listener: (snapshot: UserProfileSnapshot) => void,
  onError?: (error: unknown) => void,
): () => void {
  return onSnapshot(
    doc(db, USERS_COLLECTION, uid),
    { includeMetadataChanges: true },
    (snapshot) => {
      listener({
        profile: toProfile(uid, snapshot.data()),
        fromCache: snapshot.metadata.fromCache,
      });
    },
    onError ??
      ((error: unknown) => {
        reportSyncError(toUserMessage(error, translateNow('errors.profileFailed')));
      }),
  );
}

export async function updateMoneySettings(
  uid: string,
  values: { currentBalance: number; monthlyIncome: number | null },
): Promise<void> {
  await setDoc(
    doc(db, USERS_COLLECTION, uid),
    { uid, currentBalance: values.currentBalance, monthlyIncome: values.monthlyIncome },
    { merge: true },
  );
}

export async function updateNotificationSettings(
  uid: string,
  enabled: boolean,
): Promise<void> {
  await setDoc(
    doc(db, USERS_COLLECTION, uid),
    { uid, notificationsEnabled: enabled },
    { merge: true },
  );
}

// Update all goals' currency alongside profile so mismatched-currency goals are not excluded from free-money calculations.
export async function updateCurrency(uid: string, currency: string): Promise<void> {
  const userRef = doc(db, USERS_COLLECTION, uid);
  const goals = await getDocs(collection(db, USERS_COLLECTION, uid, GOALS_COLLECTION));

  const batch = writeBatch(db);
  batch.set(userRef, { uid, currency }, { merge: true });
  goals.forEach((goal) => {
    if (goal.data().currency === currency) return;
    batch.set(
      doc(db, USERS_COLLECTION, uid, GOALS_COLLECTION, goal.id),
      { currency },
      { merge: true },
    );
  });
  await batch.commit();
}
