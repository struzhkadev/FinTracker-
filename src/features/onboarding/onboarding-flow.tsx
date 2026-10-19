import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ProgressBar } from '@/components/progress-bar';
import { completeOnboarding, type OnboardingDraft } from '@/features/finance/collections';
import { StepAmount } from '@/features/onboarding/steps/step-amount';
import { StepCategories } from '@/features/onboarding/steps/step-categories';
import { StepCurrency } from '@/features/onboarding/steps/step-currency';
import { StepGoal } from '@/features/onboarding/steps/step-goal';
import {
  INITIAL_ONBOARDING_STATE,
  ONBOARDING_STEPS,
  type OnboardingState,
  type StepKey,
} from '@/features/onboarding/types';
import { toUserMessage } from '@/lib/errors';
import { parseAmount, parseMoney } from '@/lib/format';
import { LIMITS } from '@/lib/limits';
import { spacing, useTheme } from '@/theme';

/** Собирает черновик онбординга в то, что уйдёт в Firestore. */
function buildDraft(state: OnboardingState): OnboardingDraft {
  const goalTitle = state.goal.title.trim();
  const goalAmount = parseMoney(state.goal.targetAmount);

  return {
    currency: state.currency,
    monthlyIncome: parseMoney(state.monthlyIncome),
    // Остаток разбираем мягче: «0» — это «начинаю с нуля», а не пропущенный шаг.
    currentBalance: parseAmount(state.currentBalance),
    categories: state.categories,
    goal:
      goalTitle && goalAmount
        ? { title: goalTitle, targetAmount: goalAmount, deadline: state.goal.deadline }
        : null,
  };
}

/** Пропуск очищает поля шага, чтобы пустые данные не попали в базу. */
function clearedState(current: OnboardingState, stepKey: StepKey): OnboardingState {
  switch (stepKey) {
    case 'income':
      return { ...current, monthlyIncome: '' };
    case 'balance':
      return { ...current, currentBalance: '' };
    case 'goal':
      return { ...current, goal: { ...current.goal, title: '', targetAmount: '' } };
    default:
      return current;
  }
}

/**
 * Проверка черновика перед записью.
 *
 * Онбординг уходит одной пачкой (`writeBatch`): отказ на одном документе
 * отменяет всю пачку, а пользователь остаётся на оверлее без внятной причины.
 * Поэтому проверяем те же лимиты, что и правила Firestore, до отправки.
 */
function draftProblem(draft: OnboardingDraft): string | null {
  for (const category of draft.categories) {
    if (category.name.length > LIMITS.categoryName) {
      return `Название категории «${category.name}» длиннее ${LIMITS.categoryName} символов — сократите его.`;
    }
  }

  if (draft.goal && draft.goal.title.length > LIMITS.goalTitle) {
    return `Название цели длиннее ${LIMITS.goalTitle} символов — сократите его.`;
  }

  if (draft.currentBalance !== null && Math.abs(draft.currentBalance) > LIMITS.moneyAmount) {
    return 'Слишком большой остаток — проверьте сумму.';
  }

  if (draft.monthlyIncome !== null && draft.monthlyIncome > LIMITS.moneyAmount) {
    return 'Слишком большой доход — проверьте сумму.';
  }

  return null;
}

type OnboardingFlowProps = {
  uid: string;
};

/**
 * Онбординг после регистрации: пять шагов, которые наполняют профиль,
 * категории и первую цель. Показывается поверх главного экрана, пока
 * в users/{uid} не выставлен onboardingCompleted.
 *
 * Подписки сюда не входят — их добавляют на отдельной странице.
 *
 * Всё, что собрано, уходит в Firestore одной пачкой в конце — поэтому
 * «Далее» ничего не пишет, и пользователь может свободно ходить по шагам.
 */
export function OnboardingFlow({ uid }: OnboardingFlowProps) {
  const theme = useTheme();
  const [stepIndex, setStepIndex] = useState(0);
  const [state, setState] = useState<OnboardingState>(INITIAL_ONBOARDING_STATE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const step = ONBOARDING_STEPS[stepIndex];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === ONBOARDING_STEPS.length - 1;

  function update<K extends keyof OnboardingState>(key: K, value: OnboardingState[K]) {
    setState((current) => ({ ...current, [key]: value }));
  }

  function goBack() {
    setError(null);
    setStepIndex((index) => Math.max(0, index - 1));
  }

  function goNext() {
    setError(null);
    setStepIndex((index) => Math.min(ONBOARDING_STEPS.length - 1, index + 1));
  }

  /** Пропуск очищает поля шага, чтобы пустые данные не попали в базу. */
  function skipStep() {
    const cleared = clearedState(state, step.key);
    setState(cleared);

    // На последнем шаге «Пропустить» — это «пропустить цель и закончить»: иначе
    // кнопка не делала бы ничего, и пользователь оставался бы на шаге.
    if (isLastStep) {
      void handleFinish(cleared);
      return;
    }

    goNext();
  }

  async function handleFinish(nextState: OnboardingState = state) {
    if (isSubmitting) return;

    const draft = buildDraft(nextState);
    const problem = draftProblem(draft);
    if (problem) {
      setError(problem);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await completeOnboarding(uid, draft);
      // Закрывать онбординг вручную не нужно: подписка на users/{uid} увидит
      // onboardingCompleted: true, и главный экран уберёт этот оверлей.
    } catch (cause) {
      setError(
        toUserMessage(
          cause,
          'Не удалось сохранить данные. Проверьте соединение и попробуйте ещё раз.',
        ),
      );
      setIsSubmitting(false);
    }
  }

  function renderStep() {
    switch (step.key) {
      case 'currency':
        return (
          <StepCurrency
            value={state.currency}
            onChange={(currency) => update('currency', currency)}
          />
        );
      case 'income':
        return (
          <StepAmount
            title="Месячный доход"
            subtitle="Поможет считать, сколько можно потратить, и строить прогнозы."
            placeholder="2000"
            value={state.monthlyIncome}
            onChange={(monthlyIncome) => update('monthlyIncome', monthlyIncome)}
            currency={state.currency}
            hint="Можно оставить пустым — заполните позже."
          />
        );
      case 'balance':
        return (
          <StepAmount
            title="Текущий баланс"
            subtitle="Сколько денег у вас сейчас. Пригодится для остатка до конца месяца."
            placeholder="500"
            value={state.currentBalance}
            onChange={(currentBalance) => update('currentBalance', currentBalance)}
            currency={state.currency}
            hint="Можно оставить пустым — заполните позже."
          />
        );
      case 'categories':
        return (
          <StepCategories
            categories={state.categories}
            onChange={(categories) => update('categories', categories)}
          />
        );
      case 'goal':
        return (
          <StepGoal
            value={state.goal}
            onChange={(goal) => update('goal', goal)}
            currency={state.currency}
          />
        );
    }
  }

  return (
    <View style={[styles.overlay, { backgroundColor: theme.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.progress}>
            <Text style={[styles.progressLabel, { color: theme.textMuted }]}>
              Шаг {stepIndex + 1} из {ONBOARDING_STEPS.length}
            </Text>
            <ProgressBar value={(stepIndex + 1) / ONBOARDING_STEPS.length} />
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {renderStep()}
          </ScrollView>

          <View style={styles.actions}>
            {error ? (
              <Text
                style={[styles.error, { color: theme.danger }]}
                accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}

            {step.skippable ? (
              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={skipStep}
                style={styles.skip}>
                <Text style={[styles.skipText, { color: theme.primary }]}>Пропустить</Text>
              </Pressable>
            ) : null}

            <View style={styles.buttons}>
              {!isFirstStep ? (
                <Button
                  label="Назад"
                  variant="outline"
                  disabled={isSubmitting}
                  onPress={goBack}
                  style={styles.button}
                />
              ) : null}

              <Button
                label={isLastStep ? 'Готово' : 'Далее'}
                loading={isSubmitting}
                onPress={isLastStep ? () => void handleFinish() : goNext}
                style={styles.button}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  progress: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  actions: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(127,127,127,0.2)',
    paddingTop: spacing.md,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    flex: 1,
  },
  skip: {
    alignSelf: 'center',
    paddingVertical: spacing.xs,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  error: {
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
});
