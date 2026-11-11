/**
 * Чтение и запись подписок в Firestore.
 *
 * Путь: `users/{uid}/subscriptions/{subscriptionId}`.
 *
 * Экран не знает про Firestore: он получает готовый `Subscription[]` и отдаёт
 * изменения сюда. Благодаря этому логика сортировки и фильтрации остаётся
 * чистой (см. logic.ts), а источник данных можно поменять в одном месте.
 */
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from '@react-native-firebase/firestore';

import { createSubscriptionCharge } from '@/features/expenses/repository';
import { translateNow } from '@/i18n';
import { reportLoadFailure } from '@/lib/errors';
import { db } from '@/lib/firebase';

import { badgeFromName } from './service-catalog';
import type {
  BillingPeriod,
  NewSubscription,
  ReminderDays,
  Subscription,
  SubscriptionCategory,
} from './types';

const COLLECTION = 'subscriptions';

/** Что разрешено менять у существующей подписки. */
export type SubscriptionPatch = Partial<{
  isCancelled: boolean;
  isPaused: boolean;
  reminderDays: ReminderDays;
  nextPaymentAt: Date;
  endsAt: Date;
}>;

/** Форма документа в Firestore. Даты там лежат как Timestamp, а не как Date. */
type SubscriptionDocument = {
  serviceKey?: string | null;
  name?: string;
  category?: SubscriptionCategory;
  plan?: string;
  price?: number;
  period?: BillingPeriod;
  nextPaymentAt?: Timestamp;
  endsAt?: Timestamp;
  anchorDay?: number;
  isTrial?: boolean;
  isCancelled?: boolean;
  isPaused?: boolean;
  canPause?: boolean;
  reminderDays?: ReminderDays;
  color?: string;
  badge?: string;
  createdAt?: Timestamp;
};

function subscriptionsCollection(uid: string) {
  return collection(db, 'users', uid, COLLECTION);
}

/** Timestamp → Date. Молча подставляем запасную дату, если поле битое. */
function toDate(value: unknown, fallback: Date): Date {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return fallback;
}

/**
 * Ключ тарифа по сохранённому тексту.
 *
 * Тариф теперь вводит сам пользователь, поэтому переводить нечего: ключ всегда
 * null, а на экране показывается его текст. Функция оставлена, чтобы старые
 * документы читались тем же кодом.
 */
function derivePlanKey(_serviceKey: string | null, _plan: string): string | null {
  return null;
}

function toSubscription(id: string, data: DocumentData): Subscription {
  const raw = data as SubscriptionDocument;
  const name = raw.name ?? translateNow('fallback.subscriptionName');
  // Дата нужна всегда: без неё карточка не построит ни прогресс, ни подпись.
  const fallback = new Date();
  const nextPaymentAt = toDate(raw.nextPaymentAt, fallback);
  const plan = raw.plan ?? '';

  return {
    id,
    serviceKey: raw.serviceKey ?? null,
    name,
    category: raw.category ?? 'other',
    plan,
    planKey: derivePlanKey(raw.serviceKey ?? null, plan),
    price: typeof raw.price === 'number' ? raw.price : 0,
    period: raw.period === 'year' ? 'year' : 'month',
    nextPaymentAt,
    endsAt: toDate(raw.endsAt, fallback),
    // У старых документов поля нет — берём день из ближайшего списания.
    anchorDay:
      typeof raw.anchorDay === 'number' && raw.anchorDay >= 1 && raw.anchorDay <= 31
        ? raw.anchorDay
        : nextPaymentAt.getDate(),
    isTrial: raw.isTrial === true,
    isCancelled: raw.isCancelled === true,
    isPaused: raw.isPaused === true,
    // Паузу теперь отмечает пользователь при создании; у старых документов
    // поля могло не быть — тогда считаем, что пауза недоступна.
    canPause: raw.canPause === true,
    reminderDays: raw.reminderDays === 3 ? 3 : 1,
    color: raw.color ?? '#2563EB',
    badge: raw.badge ?? badgeFromName(name),
    createdAt: raw.createdAt ? toDate(raw.createdAt, fallback) : null,
  };
}

function addDays(from: Date, days: number): Date {  const date = new Date(from);
  date.setDate(date.getDate() + days);
  date.setHours(12, 0, 0, 0);
  return date;
}

/**
 * Подписка на список подписок пользователя.
 *
 * `includeMetadataChanges: true` — тот же приём, что и в профиле: без него
 * первый снимок приходит из кэша, а повторный (с сервера) SDK не отдаёт,
 * если сами данные не изменились.
 */
export function subscribeToSubscriptions(
  uid: string,
  onData: (items: Subscription[]) => void,
  /** Необязателен: экрану, который просто показывает список, обрабатывать ошибку нечем. */
  onError?: (error: Error) => void,
): () => void {
  const reference = query(subscriptionsCollection(uid), orderBy('nextPaymentAt', 'asc'));

  return onSnapshot(
    reference,
    { includeMetadataChanges: true },
    (snapshot) => {
      onData(snapshot.docs.map((item) => toSubscription(item.id, item.data())));
    },
    onError ?? reportLoadFailure('data.subscriptions'),
  );
}

/** Добавляет подписку. Даты считаются от сегодняшнего дня. */
export async function createSubscription(
  uid: string,
  input: NewSubscription,
): Promise<void> {
  const paymentDate = addDays(new Date(), input.daysUntilPayment);
  const reference = doc(subscriptionsCollection(uid));

  await setDoc(reference, {
    serviceKey: input.serviceKey,
    name: input.name.trim(),
    category: input.category,
    plan: input.plan.trim(),
    price: input.price,
    period: input.period,
    nextPaymentAt: paymentDate,
    // Для подписки конец оплаченного периода совпадает со следующим списанием.
    endsAt: paymentDate,
    // Опорный день приходит из формы: стандартный срок — сегодняшнее число
    // (31 января остаётся 31-м в марте), свой срок — день первой оплаты.
    anchorDay: input.anchorDay,
    isTrial: input.isTrial,
    isCancelled: false,
    isPaused: false,
    canPause: input.canPause,
    reminderDays: 1,
    color: input.color,
    badge: input.badge,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Первый период. Если следующее списание ровно через период (месяц или год),
  // значит человек оплатил сегодня — сразу пишем расход. Если меньше (например,
  // «истекает через 15 дней»), он платил раньше и вне приложения: тогда первая
  // запись появится в день указанного списания.
  //
  // Бесплатную подписку (цена 0) не записываем: правило расходов требует
  // amount > 0, и такая запись отбивалась бы, оставляя подписку «оплаченной»
  // без расхода. Период при этом всё равно отсчитывается.
  if (input.price > 0 && !input.isTrial && paidToday(input.period, input.daysUntilPayment)) {
    await createSubscriptionCharge(uid, {
      subscriptionId: reference.id,
      subscriptionName: input.name.trim(),
      amount: input.price,
      chargedAt: new Date(),
    });
  }
}

/**
 * Минимальная и максимальная длина «полного» периода: месяц бывает 28–31 день,
 * год — 365/366. Верхняя граница важна: «через 45 дней» — это не оплата сегодня.
 */
function paidToday(period: NewSubscription['period'], days: number): boolean {
  const min = period === 'month' ? 28 : 360;
  const max = period === 'month' ? 31 : 366;
  return days >= min && days <= max;
}

/** Обновляет отдельные поля подписки. */
export async function updateSubscription(
  uid: string,
  id: string,
  patch: SubscriptionPatch,
): Promise<void> {
  await updateDoc(doc(db, 'users', uid, COLLECTION, id), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

/** Удаляет документ подписки. */
export async function deleteSubscription(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, COLLECTION, id));
}
