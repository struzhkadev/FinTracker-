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
import { SUBSCRIPTIONS_COLLECTION, USERS_COLLECTION } from '@/features/finance/constants';
import { translateNow } from '@/i18n';
import { atNoon, isSameDay, toDate } from '@/lib/date';
import { reportLoadFailure } from '@/lib/errors';
import { db } from '@/lib/firebase';
import { design } from '@/theme/design';

import { stepFrom } from './charges';
import { badgeFromName } from './service-catalog';
import type {
  BillingPeriod,
  NewSubscription,
  ReminderDays,
  Subscription,
  SubscriptionCategory,
} from './types';

export type SubscriptionPatch = Partial<{
  isCancelled: boolean;
  isPaused: boolean;
  isTrial: boolean;
  reminderDays: ReminderDays;
  nextPaymentAt: Date;
  endsAt: Date;
}>;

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
  return collection(db, USERS_COLLECTION, uid, SUBSCRIPTIONS_COLLECTION);
}

function toSubscription(id: string, data: DocumentData): Subscription {
  const raw = data as SubscriptionDocument;
  const name = raw.name ?? translateNow('fallback.subscriptionName');
  const fallback = new Date();
  const nextPaymentAt = toDate(raw.nextPaymentAt, fallback);
  const plan = raw.plan ?? '';

  return {
    id,
    serviceKey: raw.serviceKey ?? null,
    name,
    category: raw.category ?? 'other',
    plan,
    price: typeof raw.price === 'number' && Number.isFinite(raw.price) ? raw.price : 0,
    period: raw.period === 'year' ? 'year' : 'month',
    nextPaymentAt,
    endsAt: toDate(raw.endsAt, fallback),
    anchorDay:
      typeof raw.anchorDay === 'number' && raw.anchorDay >= 1 && raw.anchorDay <= 31
        ? raw.anchorDay
        : nextPaymentAt.getDate(),
    isTrial: raw.isTrial === true,
    isCancelled: raw.isCancelled === true,
    isPaused: raw.isPaused === true,
    canPause: raw.canPause === true,
    reminderDays: raw.reminderDays === 3 ? 3 : 1,
    color: raw.color ?? design.accent,
    badge: raw.badge ?? badgeFromName(name),
    createdAt: raw.createdAt ? toDate(raw.createdAt, fallback) : null,
  };
}

function addDays(from: Date, days: number): Date {
  const date = new Date(from);
  date.setDate(date.getDate() + days);
  date.setHours(12, 0, 0, 0);
  return date;
}

export function subscribeToSubscriptions(
  uid: string,
  onData: (items: Subscription[]) => void,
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

export async function createSubscription(
  uid: string,
  input: NewSubscription,
): Promise<void> {
  const now = new Date();
  const paymentDate = addDays(now, input.daysUntilPayment);
  const reference = doc(subscriptionsCollection(uid));

  await setDoc(reference, {
    serviceKey: input.serviceKey,
    name: input.name.trim(),
    category: input.category,
    plan: input.plan.trim(),
    price: input.price,
    period: input.period,
    nextPaymentAt: paymentDate,
    endsAt: paymentDate,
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

  const expectedFullCycle = stepFrom(
    atNoon(now),
    input.period === 'month' ? 1 : 12,
    now.getDate(),
  );
  const shouldChargeToday =
    input.price > 0 &&
    !input.isTrial &&
    (input.chargeToday ?? isSameDay(paymentDate, expectedFullCycle));

  if (shouldChargeToday) {
    await createSubscriptionCharge(uid, {
      subscriptionId: reference.id,
      subscriptionName: input.name.trim(),
      amount: input.price,
      chargedAt: atNoon(now),
    });
  }
}

export async function updateSubscription(
  uid: string,
  id: string,
  patch: SubscriptionPatch,
): Promise<void> {
  await updateDoc(doc(db, USERS_COLLECTION, uid, SUBSCRIPTIONS_COLLECTION, id), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSubscription(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(db, USERS_COLLECTION, uid, SUBSCRIPTIONS_COLLECTION, id));
}
