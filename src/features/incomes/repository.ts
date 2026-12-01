import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from '@react-native-firebase/firestore';

import { INCOMES_COLLECTION, USERS_COLLECTION } from '@/features/finance/constants';
import { translateNow } from '@/i18n';
import { toDate } from '@/lib/date';
import { reportLoadFailure } from '@/lib/errors';
import { db } from '@/lib/firebase';

import type { Income, NewIncome } from './types';

type IncomeDocument = {
  amount?: number;
  categoryKey?: string;
  categoryName?: string;
  categoryIcon?: string;
  comment?: string;
  receivedAt?: Timestamp;
  createdAt?: Timestamp;
};

function incomesCollection(uid: string) {
  return collection(db, USERS_COLLECTION, uid, INCOMES_COLLECTION);
}

function toIncome(id: string, data: DocumentData, pending = false): Income {
  const raw = data as IncomeDocument;
  const fallback = new Date();

  return {
    id,
    amount: typeof raw.amount === 'number' && Number.isFinite(raw.amount) ? raw.amount : 0,
    categoryKey: raw.categoryKey ?? 'other',
    categoryName: raw.categoryName ?? translateNow('fallback.incomeCategory'),
    categoryIcon: raw.categoryIcon ?? '➕',
    comment: raw.comment ?? '',
    receivedAt: toDate(raw.receivedAt, fallback),
    createdAt: raw.createdAt ? toDate(raw.createdAt, fallback) : null,
    pending,
  };
}

export function subscribeToIncomes(
  uid: string,
  onData: (items: Income[]) => void,
  onError?: (error: Error) => void,
): () => void {
  return onSnapshot(
    incomesCollection(uid),
    { includeMetadataChanges: true },
    (snapshot) => {
      const items = snapshot.docs
        .map((item) => toIncome(item.id, item.data(), item.metadata.hasPendingWrites))
        .sort((left, right) => right.receivedAt.getTime() - left.receivedAt.getTime());
      onData(items);
    },
    onError ?? reportLoadFailure('data.incomes'),
  );
}

export async function createIncome(uid: string, input: NewIncome): Promise<void> {
  const reference = doc(incomesCollection(uid));

  await setDoc(reference, {
    amount: input.amount,
    categoryKey: input.categoryKey,
    categoryName: input.categoryName.trim(),
    categoryIcon: input.categoryIcon,
    comment: input.comment.trim(),
    receivedAt: input.receivedAt,
    createdAt: serverTimestamp(),
  });
}

export async function deleteIncome(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(db, USERS_COLLECTION, uid, INCOMES_COLLECTION, id));
}

export async function getIncome(uid: string, id: string): Promise<Income | null> {
  const snapshot = await getDoc(doc(db, USERS_COLLECTION, uid, INCOMES_COLLECTION, id));
  return snapshot.exists() ? toIncome(id, snapshot.data() ?? {}) : null;
}

export async function updateIncome(uid: string, id: string, input: NewIncome): Promise<void> {
  await updateDoc(doc(db, USERS_COLLECTION, uid, INCOMES_COLLECTION, id), {
    amount: input.amount,
    categoryKey: input.categoryKey,
    categoryName: input.categoryName.trim(),
    categoryIcon: input.categoryIcon,
    comment: input.comment.trim(),
    receivedAt: input.receivedAt,
  });
}
