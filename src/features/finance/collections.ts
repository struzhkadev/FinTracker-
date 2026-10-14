/**
 * Чтение и запись финансовых данных пользователя в Firestore.
 *
 * Все коллекции — подколлекции ветки users/{uid}, поэтому правила безопасности
 * описываются один раз, а запросы не требуют фильтра по владельцу.
 */
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
} from '@react-native-firebase/firestore';

import type {
  Category,
  Goal,
  Subscription,
  SubscriptionPeriod,
} from '@/features/finance/model';
import { db } from '@/lib/firebase';

const USERS = 'users';
const CATEGORIES = 'categories';
const GOALS = 'goals';
const SUBSCRIPTIONS = 'subscriptions';

/**
 * Идентификаторы генерируем сами: онбординг пишет пачку документов сразу,
 * а предсказуемые id проще отлаживать и повторять при неудачной записи.
 */
function createDocumentId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export type OnboardingCategoryInput = {
  name: string;
  icon: string;
  isCustom: boolean;
};

export type OnboardingDraft = {
  currency: string;
  monthlyIncome: number | null;
  currentBalance: number | null;
  categories: OnboardingCategoryInput[];
  goal: { title: string; targetAmount: number; deadline: string } | null;
  subscription: {
    title: string;
    amount: number;
    period: SubscriptionPeriod;
    nextPaymentDate: string;
  } | null;
};

/**
 * Записывает результаты онбординга одной пачкой: либо всё, либо ничего.
 * Без сети Firestore поставит запись в очередь и отправит её сам.
 */
export async function completeOnboarding(uid: string, draft: OnboardingDraft): Promise<void> {
  const batch = writeBatch(db);

  batch.set(
    doc(db, USERS, uid),
    {
      // uid пишем и здесь: если документ профиля почему-то не создался при входе,
      // пачка его создаст, а правила требуют совпадения uid с путём.
      uid,
      currency: draft.currency,
      monthlyIncome: draft.monthlyIncome,
      currentBalance: draft.currentBalance,
      onboardingCompleted: true,
      onboardingCompletedAt: serverTimestamp(),
    },
    { merge: true },
  );

  for (const category of draft.categories) {
    batch.set(doc(db, USERS, uid, CATEGORIES, createDocumentId('cat')), {
      name: category.name,
      icon: category.icon,
      isCustom: category.isCustom,
      createdAt: serverTimestamp(),
    });
  }

  if (draft.goal) {
    batch.set(doc(db, USERS, uid, GOALS, createDocumentId('goal')), {
      title: draft.goal.title,
      targetAmount: draft.goal.targetAmount,
      savedAmount: 0,
      deadline: draft.goal.deadline,
      currency: draft.currency,
      createdAt: serverTimestamp(),
    });
  }

  if (draft.subscription) {
    batch.set(doc(db, USERS, uid, SUBSCRIPTIONS, createDocumentId('sub')), {
      title: draft.subscription.title,
      amount: draft.subscription.amount,
      currency: draft.currency,
      period: draft.subscription.period,
      nextPaymentDate: draft.subscription.nextPaymentDate,
      createdAt: serverTimestamp(),
    });
  }

  await batch.commit();
}

function toNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function toCategory(id: string, data: Record<string, unknown>): Category {
  return {
    id,
    name: typeof data.name === 'string' ? data.name : 'Без названия',
    icon: typeof data.icon === 'string' ? data.icon : '📦',
    isCustom: data.isCustom === true,
  };
}

function toGoal(id: string, data: Record<string, unknown>): Goal {
  return {
    id,
    title: typeof data.title === 'string' ? data.title : 'Цель',
    targetAmount: toNumber(data.targetAmount),
    savedAmount: toNumber(data.savedAmount),
    deadline: typeof data.deadline === 'string' ? data.deadline : '',
    currency: typeof data.currency === 'string' ? data.currency : 'BYN',
  };
}

function toSubscription(id: string, data: Record<string, unknown>): Subscription {
  const period = data.period;
  return {
    id,
    title: typeof data.title === 'string' ? data.title : 'Подписка',
    amount: toNumber(data.amount),
    currency: typeof data.currency === 'string' ? data.currency : 'BYN',
    period: period === 'weekly' || period === 'yearly' ? period : 'monthly',
    nextPaymentDate: typeof data.nextPaymentDate === 'string' ? data.nextPaymentDate : '',
  };
}

export function subscribeToCategories(
  uid: string,
  listener: (categories: Category[]) => void,
): () => void {
  return onSnapshot(collection(db, USERS, uid, CATEGORIES), (snapshot) => {
    const categories = snapshot.docs
      .map((item) => toCategory(item.id, item.data()))
      .sort((left, right) => left.name.localeCompare(right.name, 'ru'));
    listener(categories);
  });
}

export function subscribeToGoals(uid: string, listener: (goals: Goal[]) => void): () => void {
  return onSnapshot(collection(db, USERS, uid, GOALS), (snapshot) => {
    const goals = snapshot.docs
      .map((item) => toGoal(item.id, item.data()))
      .sort((left, right) => left.deadline.localeCompare(right.deadline));
    listener(goals);
  });
}

export function subscribeToSubscriptions(
  uid: string,
  listener: (subscriptions: Subscription[]) => void,
): () => void {
  return onSnapshot(collection(db, USERS, uid, SUBSCRIPTIONS), (snapshot) => {
    // Ближайшие платежи сверху — сортируем на клиенте, чтобы не заводить индексы.
    const subscriptions = snapshot.docs
      .map((item) => toSubscription(item.id, item.data()))
      .sort((left, right) => left.nextPaymentDate.localeCompare(right.nextPaymentDate));
    listener(subscriptions);
  });
}

/** Ручное обновление профиля (например, смена валюты в настройках). */
export async function updateCurrency(uid: string, currency: string): Promise<void> {
  await setDoc(doc(db, USERS, uid), { currency }, { merge: true });
}
