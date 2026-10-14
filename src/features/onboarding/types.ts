/**
 * Состояние онбординга: черновик, который заполняется по шагам и уходит
 * в Firestore одной пачкой в самом конце (см. onboarding-flow.tsx).
 *
 * Суммы держим строками — так их удобно показывать в TextInput, а разбираем
 * в числа только при отправке.
 */
import { DEFAULT_CURRENCY } from '@/features/finance/currencies';
import { DEFAULT_CATEGORIES, type SubscriptionPeriod } from '@/features/finance/model';

export type CategoryDraft = {
  name: string;
  icon: string;
  isCustom: boolean;
};

export type GoalDraft = {
  title: string;
  targetAmount: string;
  deadlineMonths: number;
};

export type SubscriptionDraft = {
  title: string;
  amount: string;
  period: SubscriptionPeriod;
};

export type OnboardingState = {
  currency: string;
  monthlyIncome: string;
  currentBalance: string;
  categories: CategoryDraft[];
  goal: GoalDraft;
  subscription: SubscriptionDraft;
};

export const INITIAL_ONBOARDING_STATE: OnboardingState = {
  currency: DEFAULT_CURRENCY,
  monthlyIncome: '',
  currentBalance: '',
  categories: DEFAULT_CATEGORIES.map((category) => ({ ...category, isCustom: false })),
  goal: { title: '', targetAmount: '', deadlineMonths: 6 },
  subscription: { title: '', amount: '', period: 'monthly' },
};

export const GOAL_DEADLINE_OPTIONS = [
  { months: 3, label: '3 месяца' },
  { months: 6, label: 'полгода' },
  { months: 12, label: 'год' },
  { months: 24, label: '2 года' },
];

export type StepKey =
  | 'currency'
  | 'income'
  | 'balance'
  | 'categories'
  | 'goal'
  | 'subscription';

export type StepDefinition = {
  key: StepKey;
  /** Обязательные шаги нельзя пропустить. */
  required: boolean;
  /** Шаги, которые можно пройти, ничего не заполняя. */
  skippable: boolean;
};

/**
 * Порядок шагов онбординга. Заголовки и пояснения живут в самих компонентах
 * шагов — рядом с полями, к которым относятся.
 */
export const ONBOARDING_STEPS: StepDefinition[] = [
  { key: 'currency', required: true, skippable: false },
  { key: 'income', required: false, skippable: true },
  { key: 'balance', required: false, skippable: true },
  // Категории размечены заранее: «пропустить» здесь значит «оставить набор по умолчанию».
  { key: 'categories', required: false, skippable: false },
  { key: 'goal', required: false, skippable: true },
  { key: 'subscription', required: false, skippable: true },
];
