/**
 * Чтение и запись расходов в Firestore.
 *
 * Путь: `users/{uid}/expenses/{expenseId}`.
 *
 * Экран не знает про Firestore: он получает готовый `Expense[]` и отдаёт
 * изменения сюда. Логика отчётов при этом остаётся чистой (см.
 * src/features/analytics/logic.ts) и проверяется без базы.
 */
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type DocumentData,
} from '@react-native-firebase/firestore';

import { db } from '@/lib/firebase';

import type { Expense, NewExpense } from './types';

const COLLECTION = 'expenses';

/** Форма документа в Firestore. Даты там лежат как Timestamp, а не как Date. */
type ExpenseDocument = {
  amount?: number;
  categoryId?: string;
  categoryName?: string;
  categoryIcon?: string;
  comment?: string;
  spentAt?: Timestamp;
  createdAt?: Timestamp;
};

function expensesCollection(uid: string) {
  return collection(db, 'users', uid, COLLECTION);
}

/** Timestamp → Date. Молча подставляем запасную дату, если поле битое. */
function toDate(value: unknown, fallback: Date): Date {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return fallback;
}

function toExpense(id: string, data: DocumentData): Expense {
  const raw = data as ExpenseDocument;
  const fallback = new Date();

  return {
    id,
    amount: typeof raw.amount === 'number' ? raw.amount : 0,
    categoryId: raw.categoryId ?? '',
    categoryName: raw.categoryName ?? 'Без категории',
    categoryIcon: raw.categoryIcon ?? '📦',
    comment: raw.comment ?? '',
    spentAt: toDate(raw.spentAt, fallback),
    createdAt: raw.createdAt ? toDate(raw.createdAt, fallback) : null,
  };
}

/**
 * Подписка на список расходов.
 *
 * `includeMetadataChanges: true` — тот же приём, что в подписках и профиле:
 * без него второй снимок (с сервера) не придёт, если данные не изменились.
 * Сортировка на клиенте: свежие траты сверху, без составных индексов.
 */
export function subscribeToExpenses(
  uid: string,
  onData: (items: Expense[]) => void,
  onError?: (error: Error) => void,
): () => void {
  return onSnapshot(
    expensesCollection(uid),
    { includeMetadataChanges: true },
    (snapshot) => {
      const items = snapshot.docs
        .map((item) => toExpense(item.id, item.data()))
        .sort((left, right) => right.spentAt.getTime() - left.spentAt.getTime());
      onData(items);
    },
    onError,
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
  await deleteDoc(doc(db, 'users', uid, COLLECTION, id));
}
