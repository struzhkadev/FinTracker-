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
  source?: string;
  subscriptionId?: string;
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

function toExpense(id: string, data: DocumentData, pending = false): Expense {
  const raw = data as ExpenseDocument;
  const fallback = new Date();

  return {
    id,
    amount: typeof raw.amount === 'number' ? raw.amount : 0,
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
  await deleteDoc(doc(db, 'users', uid, COLLECTION, id));
}

/** Чтение одной траты: нужно экрану правки, который открывается по id. */
export async function getExpense(uid: string, id: string): Promise<Expense | null> {
  const snapshot = await getDoc(doc(db, 'users', uid, COLLECTION, id));
  return snapshot.exists() ? toExpense(id, snapshot.data() ?? {}) : null;
}

/**
 * Правка траты.
 *
 * `createdAt` не трогаем: он про то, когда запись завели, а не когда потратили.
 * Проверки те же, что при создании: положительная сумма и непустая категория —
 * их требует правило Firestore, иначе запись отобьётся.
 */
export async function updateExpense(uid: string, id: string, input: NewExpense): Promise<void> {
  await updateDoc(doc(db, 'users', uid, COLLECTION, id), {
    amount: input.amount,
    categoryId: input.categoryId,
    categoryName: input.categoryName.trim(),
    categoryIcon: input.categoryIcon,
    comment: input.comment.trim(),
    spentAt: input.spentAt,
  });
}

/** Категория, под которой в отчётах видны списания подписок. */
export const SUBSCRIPTION_CATEGORY_ID = 'subscriptions';
const SUBSCRIPTION_CATEGORY_NAME = 'Подписки';
const SUBSCRIPTION_CATEGORY_ICON = '🔁';

export type SubscriptionCharge = {
  subscriptionId: string;
  /** Название подписки — уходит в комментарий записи. */
  subscriptionName: string;
  amount: number;
  chargedAt: Date;
};

/**
 * Идентификатор записи о списании: одна подписка плюс одна дата.
 *
 * Идентификатор детерминированный, поэтому повторная синхронизация не создаёт
 * дублей: тот же платёж — тот же документ.
 */
export function chargeDocumentId(subscriptionId: string, chargedAt: Date): string {
  const month = `${chargedAt.getMonth() + 1}`.padStart(2, '0');
  const day = `${chargedAt.getDate()}`.padStart(2, '0');
  return `sub_${subscriptionId}_${chargedAt.getFullYear()}-${month}-${day}`;
}

/**
 * Запись о списании подписки — обычный расход.
 *
 * Именно поэтому в аналитике больше не нужна отдельная «псевдокатегория
 * подписок»: они попадают в отчёты наравне с остальными тратами, а баланс
 * становится честным без ручного ввода.
 */
export async function createSubscriptionCharge(
  uid: string,
  charge: SubscriptionCharge,
): Promise<void> {
  await setDoc(doc(db, 'users', uid, COLLECTION, chargeDocumentId(charge.subscriptionId, charge.chargedAt)), {
    amount: charge.amount,
    categoryId: SUBSCRIPTION_CATEGORY_ID,
    categoryName: SUBSCRIPTION_CATEGORY_NAME,
    categoryIcon: SUBSCRIPTION_CATEGORY_ICON,
    comment: charge.subscriptionName,
    spentAt: charge.chargedAt,
    source: 'subscription',
    subscriptionId: charge.subscriptionId,
    createdAt: serverTimestamp(),
  });
}
