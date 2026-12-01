import { DEFAULT_CURRENCY } from '@/features/finance/currencies';
import {
  DEFAULT_CATEGORIES,
  addMonths,
  toIsoDate,
  type CategoryDraft,
} from '@/features/finance/model';

export type { CategoryDraft };

export type GoalDraft = {
  title: string;
  targetAmount: string;
  deadline: string;
};

export type OnboardingState = {
  currency: string;
  monthlyIncome: string;
  currentBalance: string;
  categories: CategoryDraft[];
  goal: GoalDraft;
};

export function createInitialOnboardingState(now: Date = new Date()): OnboardingState {
  return {
    currency: DEFAULT_CURRENCY,
    monthlyIncome: '',
    currentBalance: '',
    categories: DEFAULT_CATEGORIES.map((category) => ({ ...category, isCustom: false })),
    goal: { title: '', targetAmount: '', deadline: toIsoDate(addMonths(now, 6)) },
  };
}

export const GOAL_DEADLINE_OPTIONS = [
  { months: 3, labelKey: 'onboarding.goal.option3m' },
  { months: 6, labelKey: 'onboarding.goal.option6m' },
  { months: 12, labelKey: 'onboarding.goal.option1y' },
  { months: 24, labelKey: 'onboarding.goal.option2y' },
] as const;

export type StepKey = 'currency' | 'income' | 'balance' | 'categories' | 'goal';

export type StepDefinition = {
  key: StepKey;
  skippable: boolean;
};

export const ONBOARDING_STEPS: StepDefinition[] = [
  { key: 'currency', skippable: false },
  { key: 'income', skippable: true },
  { key: 'balance', skippable: true },
  { key: 'categories', skippable: true },
  { key: 'goal', skippable: true },
];
