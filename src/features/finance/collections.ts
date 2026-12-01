import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from '@react-native-firebase/firestore';

import {
  CATEGORIES_COLLECTION,
  GOALS_COLLECTION,
  USERS_COLLECTION,
} from '@/features/finance/constants';
import { DEFAULT_CURRENCY } from '@/features/finance/currencies';
import type { Category, CategoryDraft, CategoryKind, Goal } from '@/features/finance/model';
import { DEFAULT_CATEGORIES } from '@/features/finance/model';
import { INCOME_CATEGORIES } from '@/features/incomes/types';
import { translateNow } from '@/i18n';
import { reportLoadFailure } from '@/lib/errors';
import { db } from '@/lib/firebase';
import { toCents } from '@/lib/format';

function createDocumentId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export type OnboardingDraft = {
  currency: string;
  monthlyIncome: number | null;
  currentBalance: number | null;
  categories: CategoryDraft[];
  goal: { title: string; targetAmount: number; deadline: string } | null;
};

export async function completeOnboarding(uid: string, draft: OnboardingDraft): Promise<void> {
  const userRef = doc(db, USERS_COLLECTION, uid);

  let profileExists = false;
  let readFailed = false;
  try {
    profileExists = (await getDoc(userRef)).exists();
  } catch {
    readFailed = true;
  }

  const batch = writeBatch(db);

  batch.set(
    userRef,
    {
      uid,
      ...(profileExists || readFailed ? {} : { createdAt: serverTimestamp() }),
      currency: draft.currency,
      monthlyIncome: draft.monthlyIncome,
      currentBalance: draft.currentBalance,
      onboardingCompleted: true,
      onboardingCompletedAt: serverTimestamp(),
    },
    { merge: true },
  );

  for (const category of draft.categories) {
    batch.set(doc(db, USERS_COLLECTION, uid, CATEGORIES_COLLECTION, createDocumentId('cat')), {
      name: category.name,
      icon: category.icon,
      isCustom: category.isCustom,
      presetKey: category.presetKey,
      createdAt: serverTimestamp(),
    });
  }

  if (draft.goal) {
    batch.set(doc(db, USERS_COLLECTION, uid, GOALS_COLLECTION, createDocumentId('goal')), {
      title: draft.goal.title,
      targetAmount: draft.goal.targetAmount,
      savedAmount: 0,
      deadline: draft.goal.deadline,
      currency: draft.currency,
      createdAt: serverTimestamp(),
    });
  }

  await batch.commit();
}

function toNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

// Map legacy Russian preset names (written before presetKey existed) back to translation keys.
function derivePresetKey(kind: CategoryKind, name: string): string | null {
  const normalized = name.trim().toLowerCase();

  if (kind === 'income') {
    const preset = INCOME_CATEGORIES.find((item) => item.name.toLowerCase() === normalized);
    return preset ? `income.${preset.key}` : null;
  }

  const preset = DEFAULT_CATEGORIES.find((item) => item.name.toLowerCase() === normalized);
  return preset ? preset.presetKey : null;
}

function toCategory(id: string, data: Record<string, unknown>): Category {
  const name = typeof data.name === 'string' ? data.name : translateNow('fallback.untitledCategory');
  const kind: CategoryKind = data.kind === 'income' ? 'income' : 'expense';

  return {
    id,
    name,
    icon: typeof data.icon === 'string' ? data.icon : '📦',
    isCustom: data.isCustom === true,
    presetKey:
      typeof data.presetKey === 'string' ? data.presetKey : derivePresetKey(kind, name),
    kind,
    limit:
      typeof data.limit === 'number' && Number.isFinite(data.limit) && data.limit > 0
        ? data.limit
        : null,
  };
}

function toGoal(id: string, data: Record<string, unknown>): Goal {
  return {
    id,
    title: typeof data.title === 'string' ? data.title : translateNow('fallback.goalTitle'),
    targetAmount: toNumber(data.targetAmount),
    savedAmount: toNumber(data.savedAmount),
    deadline: typeof data.deadline === 'string' ? data.deadline : '',
    currency: typeof data.currency === 'string' ? data.currency : DEFAULT_CURRENCY,
  };
}

function compareText(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

export function subscribeToCategories(
  uid: string,
  listener: (categories: Category[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  return onSnapshot(
    collection(db, USERS_COLLECTION, uid, CATEGORIES_COLLECTION),
    { includeMetadataChanges: true },
    (snapshot) => {
      const categories = snapshot.docs
        .map((item) => toCategory(item.id, item.data()))
        .sort((left, right) => compareText(left.name.toLowerCase(), right.name.toLowerCase()));
      listener(categories);
    },
    onError ?? reportLoadFailure('data.categories'),
  );
}

export function subscribeToGoals(
  uid: string,
  listener: (goals: Goal[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  return onSnapshot(
    collection(db, USERS_COLLECTION, uid, GOALS_COLLECTION),
    { includeMetadataChanges: true },
    (snapshot) => {
      const goals = snapshot.docs
        .map((item) => toGoal(item.id, item.data()))
        .sort((left, right) => {
          if (!left.deadline && !right.deadline) return 0;
          if (!left.deadline) return 1;
          if (!right.deadline) return -1;
          return compareText(left.deadline, right.deadline);
        });
      listener(goals);
    },
    onError ?? reportLoadFailure('data.goals'),
  );
}

export type CategoryInput = {
  name: string;
  icon: string;
  isCustom: boolean;
  kind: CategoryKind;
  limit: number | null;
  presetKey?: string | null;
};

export async function createCategory(uid: string, input: CategoryInput): Promise<void> {
  await setDoc(doc(db, USERS_COLLECTION, uid, CATEGORIES_COLLECTION, createDocumentId('cat')), {
    name: input.name,
    icon: input.icon,
    isCustom: input.isCustom,
    kind: input.kind,
    limit: input.limit,
    presetKey: input.presetKey ?? null,
    createdAt: serverTimestamp(),
  });
}

export async function updateCategory(
  uid: string,
  id: string,
  changes: { name: string; icon: string; limit: number | null; presetKey?: string | null },
): Promise<void> {
  const payload: Record<string, unknown> = {
    name: changes.name,
    icon: changes.icon,
    limit: changes.limit,
  };
  if (changes.presetKey !== undefined) {
    payload.presetKey = changes.presetKey;
  }
  await updateDoc(doc(db, USERS_COLLECTION, uid, CATEGORIES_COLLECTION, id), payload);
}

export async function deleteCategory(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(db, USERS_COLLECTION, uid, CATEGORIES_COLLECTION, id));
}

export type GoalInput = {
  title: string;
  targetAmount: number;
  deadline: string;
  currency: string;
};

export async function createGoal(uid: string, input: GoalInput): Promise<void> {
  await setDoc(doc(db, USERS_COLLECTION, uid, GOALS_COLLECTION, createDocumentId('goal')), {
    title: input.title,
    targetAmount: input.targetAmount,
    savedAmount: 0,
    deadline: input.deadline,
    currency: input.currency,
    createdAt: serverTimestamp(),
  });
}

export async function updateGoal(
  uid: string,
  id: string,
  changes: Partial<GoalInput>,
): Promise<void> {
  const payload = Object.fromEntries(
    Object.entries(changes).filter(([, value]) => value !== undefined),
  );
  if (Object.keys(payload).length === 0) return;
  await updateDoc(doc(db, USERS_COLLECTION, uid, GOALS_COLLECTION, id), payload);
}

export async function deleteGoal(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(db, USERS_COLLECTION, uid, GOALS_COLLECTION, id));
}

// Use a transaction instead of increment() so security rules can validate savedAmount >= 0.
export async function depositToGoal(uid: string, id: string, delta: number): Promise<void> {
  if (!Number.isFinite(delta) || delta === 0) return;
  const reference = doc(db, USERS_COLLECTION, uid, GOALS_COLLECTION, id);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists()) return;
    const current = toNumber(snapshot.data().savedAmount);
    const next = Math.max(0, toCents(current + delta));
    transaction.update(reference, { savedAmount: next });
  });
}
