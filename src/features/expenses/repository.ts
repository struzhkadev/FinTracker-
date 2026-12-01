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

import { EXPENSES_COLLECTION, USERS_COLLECTION } from '@/features/finance/constants';
import { translateNow } from '@/i18n';
import { toDate, toIsoDate } from '@/lib/date';
import { reportLoadFailure } from '@/lib/errors';
import { db } from '@/lib/firebase';

import type { Expense, NewExpense } from './types';

type ExpenseDocument = {
  amount?: number;
  categoryId?: string;
  categoryName?: string;
  categoryIcon?: string;
  comment?: string;
  spentAt?: Timestamp;
  createdAt?: Timestamp;
  source?: string;
  subscriptionId?: string;
};

function expensesCollection(uid: string) {
  return collection(db, USERS_COLLECTION, uid, EXPENSES_COLLECTION);
}

function toExpense(id: string, data: DocumentData, pending = false): Expense {
  const raw = data as ExpenseDocument;
  const fallback = new Date();

  return {
    id,
    amount: typeof raw.amount === 'number' && Number.isFinite(raw.amount) ? raw.amount : 0,
    categoryId: raw.categoryId ?? '',
    categoryName: raw.categoryName ?? translateNow('fallback.noCategory'),
    categoryIcon: raw.categoryIcon ?? '📦',
    comment: raw.comment ?? '',
    spentAt: toDate(raw.spentAt, fallback),
    createdAt: raw.createdAt ? toDate(raw.createdAt, fallback) : null,
    source: raw.source === 'subscription' ? 'subscription' : 'manual',
    subscriptionId: raw.subscriptionId ?? null,
    pending,
  };
}

export function subscribeToExpenses(
  uid: string,
  onData: (items: Expense[]) => void,
  onError?: (error: Error) => void,
): () => void {
  return onSnapshot(
    expensesCollection(uid),
    // includeMetadataChanges is required so Firestore emits server confirmation when cached data is unchanged.
    { includeMetadataChanges: true },
    (snapshot) => {
      const items = snapshot.docs
        .map((item) => toExpense(item.id, item.data(), item.metadata.hasPendingWrites))
        .sort((left, right) => right.spentAt.getTime() - left.spentAt.getTime());
      onData(items);
    },
    onError ?? reportLoadFailure('data.expenses'),
  );
}

export async function createExpense(uid: string, input: NewExpense): Promise<void> {
  const reference = doc(expensesCollection(uid));

  await setDoc(reference, {
    amount: input.amount,
    categoryId: input.categoryId,
    categoryName: input.categoryName.trim(),
    categoryIcon: input.categoryIcon,
    comment: input.comment.trim(),
    spentAt: input.spentAt,
    createdAt: serverTimestamp(),
  });
}

export async function deleteExpense(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(db, USERS_COLLECTION, uid, EXPENSES_COLLECTION, id));
}

export async function getExpense(uid: string, id: string): Promise<Expense | null> {
  const snapshot = await getDoc(doc(db, USERS_COLLECTION, uid, EXPENSES_COLLECTION, id));
  return snapshot.exists() ? toExpense(id, snapshot.data() ?? {}) : null;
}

export async function updateExpense(uid: string, id: string, input: NewExpense): Promise<void> {
  await updateDoc(doc(db, USERS_COLLECTION, uid, EXPENSES_COLLECTION, id), {
    amount: input.amount,
    categoryId: input.categoryId,
    categoryName: input.categoryName.trim(),
    categoryIcon: input.categoryIcon,
    comment: input.comment.trim(),
    spentAt: input.spentAt,
  });
}

export const SUBSCRIPTION_CATEGORY_ID = 'subscriptions';
const SUBSCRIPTION_CATEGORY_ICON = '🔁';

export type SubscriptionCharge = {
  subscriptionId: string;
  subscriptionName: string;
  amount: number;
  chargedAt: Date;
};

// Deterministic ID (sub_<id>_<YYYY-MM-DD>) makes subscription charge syncing idempotent.
function chargeDocumentId(subscriptionId: string, chargedAt: Date): string {
  return `sub_${subscriptionId}_${toIsoDate(chargedAt)}`;
}

export async function createSubscriptionCharge(
  uid: string,
  charge: SubscriptionCharge,
): Promise<void> {
  const reference = doc(
    db,
    USERS_COLLECTION,
    uid,
    EXPENSES_COLLECTION,
    chargeDocumentId(charge.subscriptionId, charge.chargedAt),
  );
  const existing = await getDoc(reference);
  if (existing.exists()) return;

  await setDoc(reference, {
    amount: charge.amount,
    categoryId: SUBSCRIPTION_CATEGORY_ID,
    categoryName: translateNow('category.subscriptions'),
    categoryIcon: SUBSCRIPTION_CATEGORY_ICON,
    comment: charge.subscriptionName,
    spentAt: charge.chargedAt,
    source: 'subscription',
    subscriptionId: charge.subscriptionId,
    createdAt: serverTimestamp(),
  });
}
