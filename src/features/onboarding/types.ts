/**
 * Состояние онбординга: черновик, который заполняется по шагам и уходит
 * в Firestore одной пачкой в самом конце (см. onboarding-flow.tsx).
 *
 * Суммы держим строками — так их удобно показывать в TextInput, а разбираем
 * в числа только при отправке.
 */
import { DEFAULT_CURRENCY } from '@/features/finance/currencies';
import { DEFAULT_CATEGORIES, addMonths, toIsoDate } from '@/features/finance/model';

export type CategoryDraft = {
  name: string;
  icon: string;
  isCustom: boolean;
  /** Ключ пресета для перевода; null — категория введена пользователем. */
  presetKey: string | null;
};

export type GoalDraft = {
  title: string;
  targetAmount: string;
  /**
   * Срок в формате YYYY-MM-DD.
   *
   * Держим дату, а не «через сколько месяцев»: срок можно и выбрать из готовых
   * вариантов, и задать вручную в календаре — а хранить всё равно нужно дату.
   */
  deadline: string;
};

export type OnboardingState = {
  currency: string;
  monthlyIncome: string;
  currentBalance: string;
  categories: CategoryDraft[];
  goal: GoalDraft;
};

/** Срок первой цели по умолчанию — полгода, как в варианте «полгода». */
const DEFAULT_GOAL_DEADLINE = toIsoDate(addMonths(new Date(), 6));

export const INITIAL_ONBOARDING_STATE: OnboardingState = {
  currency: DEFAULT_CURRENCY,
  monthlyIncome: '',
  currentBalance: '',
  categories: DEFAULT_CATEGORIES.map((category) => ({ ...category, isCustom: false })),
  goal: { title: '', targetAmount: '', deadline: DEFAULT_GOAL_DEADLINE },
};

export const GOAL_DEADLINE_OPTIONS = [
  { months: 3, labelKey: 'onboarding.goal.option3m' },
  { months: 6, labelKey: 'onboarding.goal.option6m' },
  { months: 12, labelKey: 'onboarding.goal.option1y' },
  { months: 24, labelKey: 'onboarding.goal.option2y' },
] as const;

export type StepKey = 'currency' | 'income' | 'balance' | 'categories' | 'goal';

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
 *
 * Подписок здесь нет намеренно: их добавляют на отдельной странице, чтобы
 * онбординг оставался коротким.
 */
export const ONBOARDING_STEPS: StepDefinition[] = [
  { key: 'currency', required: true, skippable: false },
  { key: 'income', required: false, skippable: true },
  { key: 'balance', required: false, skippable: true },
  // Категории размечены заранее: «пропустить» здесь значит «оставить набор по умолчанию».
  { key: 'categories', required: false, skippable: false },
  { key: 'goal', required: false, skippable: true },
];
