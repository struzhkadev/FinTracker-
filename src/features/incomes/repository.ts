/**
 * Чтение и запись доходов в Firestore.
 *
 * Путь: `users/{uid}/incomes/{incomeId}`.
 *
 * Устроено зеркально расходам (src/features/expenses/repository.ts): экран
 * получает готовый `Income[]`, а логика отчётов остаётся чистой.
 */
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

import { reportLoadFailure } from '@/lib/errors';
import { db } from '@/lib/firebase';
import { translateNow } from '@/i18n';

import type { Income, NewIncome } from './types';

const COLLECTION = 'incomes';

/** Форма документа в Firestore. Даты там лежат как Timestamp, а не как Date. */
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
  return collection(db, 'users', uid, COLLECTION);
}

/** Timestamp → Date. Молча подставляем запасную дату, если поле битое. */
function toDate(value: unknown, fallback: Date): Date {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return fallback;
}

function toIncome(id: string, data: DocumentData, pending = false): Income {
  const raw = data as IncomeDocument;
  const fallback = new Date();

  return {
    id,
    amount: typeof raw.amount === 'number' ? raw.amount : 0,
    categoryKey: raw.categoryKey ?? 'other',
    categoryName: raw.categoryName ?? translateNow('fallback.incomeCategory'),
    categoryIcon: raw.categoryIcon ?? '➕',
    comment: raw.comment ?? '',
    receivedAt: toDate(raw.receivedAt, fallback),
    createdAt: raw.createdAt ? toDate(raw.createdAt, fallback) : null,
    pending,
  };
}

/** Подписка на список доходов: свежие поступления сверху. */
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
  await deleteDoc(doc(db, 'users', uid, COLLECTION, id));
}

/** Чтение одного дохода: нужно экрану правки, который открывается по id. */
export async function getIncome(uid: string, id: string): Promise<Income | null> {
  const snapshot = await getDoc(doc(db, 'users', uid, COLLECTION, id));
  return snapshot.exists() ? toIncome(id, snapshot.data() ?? {}) : null;
}

/**
 * Правка дохода.
 *
 * `createdAt` не трогаем: он про то, когда запись завели, а не когда получили
 * деньги. Ограничения те же, что при создании: положительная сумма и непустое
 * название источника.
 */
export async function updateIncome(uid: string, id: string, input: NewIncome): Promise<void> {
  await updateDoc(doc(db, 'users', uid, COLLECTION, id), {
    amount: input.amount,
    categoryKey: input.categoryKey,
    categoryName: input.categoryName.trim(),
    categoryIcon: input.categoryIcon,
    comment: input.comment.trim(),
    receivedAt: input.receivedAt,
  });
}
