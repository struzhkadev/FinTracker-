/**
 * Чтение и запись финансовых данных пользователя в Firestore.
 *
 * Все коллекции — подколлекции ветки users/{uid}, поэтому правила безопасности
 * описываются один раз, а запросы не требуют фильтра по владельцу.
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  writeBatch,
} from '@react-native-firebase/firestore';

import type { Category, CategoryKind, Goal } from '@/features/finance/model';
import { DEFAULT_CATEGORIES } from '@/features/finance/model';
import { INCOME_CATEGORIES } from '@/features/incomes/types';
import { translateNow } from '@/i18n';
import { reportLoadFailure } from '@/lib/errors';
import { db } from '@/lib/firebase';

const USERS = 'users';
const CATEGORIES = 'categories';
const GOALS = 'goals';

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
  /** Ключ пресета для перевода названия; null — своя категория пользователя. */
  presetKey: string | null;
};

export type OnboardingDraft = {
  currency: string;
  monthlyIncome: number | null;
  currentBalance: number | null;
  categories: OnboardingCategoryInput[];
  goal: { title: string; targetAmount: number; deadline: string } | null;
};

/**
 * Записывает результаты онбординга одной пачкой: либо всё, либо ничего.
 * Без сети Firestore поставит запись в очередь и отправит её сам.
 */
export async function completeOnboarding(uid: string, draft: OnboardingDraft): Promise<void> {
  const userRef = doc(db, USERS, uid);

  /**
   * `createdAt` нужен только при создании документа: правило обновления требует,
   * чтобы он не менялся (`firestore.rules`). Если профиль уже есть — не трогаем.
   *
   * Если прочитать документ не удалось (офлайн без кэша), поле НЕ пишем: при
   * существующем профиле это ломало бы правило обновления, а при создании
   * правило `createdAt` не требует — его проставит `ensureUserDocument`.
   */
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
      // uid пишем и здесь: если документ профиля почему-то не создался при входе,
      // пачка его создаст, а правила требуют совпадения uid с путём.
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
    batch.set(doc(db, USERS, uid, CATEGORIES, createDocumentId('cat')), {
      name: category.name,
      icon: category.icon,
      isCustom: category.isCustom,
      // Ключ лежит рядом с названием: по нему название переводится при
      // отрисовке, поэтому смена языка не требует правки данных.
      presetKey: category.presetKey,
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

  await batch.commit();
}

function toNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/**
 * Ключ пресета по сохранённому названию.
 *
 * Категории, созданные до появления `presetKey`, лежат в базе только с русским
 * названием. Без этого сопоставления они навсегда остались бы непереведёнными:
 * в английском интерфейсе так и показывались бы «Еда» и «Одежда», а вместе с
 * ними — операции, чипы фильтра и тексты уведомлений.
 *
 * Сравниваем с каноническими названиями пресетов: свои категории пользователя
 * не трогаем, даже если они случайно совпали по написанию с чужой валютой слов.
 */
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
    // Ключ пресета: у старых документов его нет — определяем по названию,
    // иначе название никогда не переведётся.
    presetKey:
      typeof data.presetKey === 'string' ? data.presetKey : derivePresetKey(kind, name),
    // Поля нет у категорий из онбординга — они про расходы.
    kind,
    // Ноль и мусор в лимите смысла не имеют — считаем это «лимита нет».
    limit: typeof data.limit === 'number' && data.limit > 0 ? data.limit : null,
  };
}

function toGoal(id: string, data: Record<string, unknown>): Goal {
  return {
    id,
    title: typeof data.title === 'string' ? data.title : translateNow('fallback.goalTitle'),
    targetAmount: toNumber(data.targetAmount),
    savedAmount: toNumber(data.savedAmount),
    deadline: typeof data.deadline === 'string' ? data.deadline : '',
    currency: typeof data.currency === 'string' ? data.currency : 'BYN',
  };
}

export function subscribeToCategories(
  uid: string,
  listener: (categories: Category[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  return onSnapshot(
    collection(db, USERS, uid, CATEGORIES),
    (snapshot) => {
      const categories = snapshot.docs
        .map((item) => toCategory(item.id, item.data()))
        .sort((left, right) => left.name.localeCompare(right.name, 'ru'));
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
    collection(db, USERS, uid, GOALS),
    (snapshot) => {
      const goals = snapshot.docs
        .map((item) => toGoal(item.id, item.data()))
        .sort((left, right) => left.deadline.localeCompare(right.deadline));
      listener(goals);
    },
    onError ?? reportLoadFailure('data.goals'),
  );
}

// ─── Категории ───────────────────────────────────────────────────────────────
//
// Набор из онбординга — только стартовая подсказка. Дальше пользователь ведёт
// списки сам: и расходные категории, и источники дохода. Расход и доход хранят
// название и иконку у себя, поэтому переименование и удаление не ломают уже
// внесённые записи.

export type CategoryInput = {
  name: string;
  icon: string;
  isCustom: boolean;
  kind: CategoryKind;
  /** Лимит трат в месяц; null — без лимита. */
  limit: number | null;
  /** Ключ перевода для пресета; null — категория создана пользователем. */
  presetKey?: string | null;
};

export async function createCategory(uid: string, input: CategoryInput): Promise<void> {
  await setDoc(doc(db, USERS, uid, CATEGORIES, createDocumentId('cat')), {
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
  await setDoc(doc(db, USERS, uid, CATEGORIES, id), changes, { merge: true });
}

export async function deleteCategory(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(db, USERS, uid, CATEGORIES, id));
}

// ─── Цели накоплений ─────────────────────────────────────────────────────────

export type GoalInput = {
  title: string;
  targetAmount: number;
  /** Срок в формате YYYY-MM-DD — так его хранит и онбординг. */
  deadline: string;
  currency: string;
};

export async function createGoal(uid: string, input: GoalInput): Promise<void> {
  await setDoc(doc(db, USERS, uid, GOALS, createDocumentId('goal')), {
    title: input.title,
    targetAmount: input.targetAmount,
    // Новую цель начинают с нуля: правила требуют savedAmount >= 0.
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
  await setDoc(doc(db, USERS, uid, GOALS, id), changes, { merge: true });
}

export async function deleteGoal(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(db, USERS, uid, GOALS, id));
}

/**
 * Пополнение цели.
 *
 * Пишем итоговую сумму внутри транзакции: правила Firestore проверяют
 * `savedAmount` как число, поэтому `increment` не подходит (в правилах это
 * служебное значение, и запись отбилась бы). Транзакция перечитывает документ
 * перед записью — так два устройства не перетирают пополнения друг друга.
 *
 * `delta` — сколько добавить (может быть отрицательным, если снимают).
 */
export async function depositToGoal(uid: string, id: string, delta: number): Promise<void> {
  const reference = doc(db, USERS, uid, GOALS, id);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(reference);
    const current = snapshot.exists() ? toNumber(snapshot.data().savedAmount) : 0;
    // Правило требует savedAmount >= 0: снятие не уводит сумму в минус.
    const next = Math.max(0, Math.round((current + delta) * 100) / 100);
    transaction.set(reference, { savedAmount: next }, { merge: true });
  });
}
