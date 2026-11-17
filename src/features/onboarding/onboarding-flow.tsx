import {
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRef, useState } from 'react';

import pageGradient from '../../../assets/ui/page-gradient.png';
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
import { useTranslation, type TranslateParams, type TranslationKey } from '@/i18n';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type Translate = (key: TranslationKey, params?: TranslateParams) => string;

/**
 * Проверка черновика перед записью.
 *
 * Онбординг уходит одной пачкой (`writeBatch`): отказ на одном документе
 * отменяет всю пачку, а пользователь остаётся на оверлее без внятной причины.
 * Поэтому проверяем те же лимиты, что и правила Firestore, до отправки.
 */
function draftProblem(draft: OnboardingDraft, t: Translate): string | null {
  for (const category of draft.categories) {
    if (category.name.length > LIMITS.categoryName) {
      return t('onboarding.categoryTooLong', {
        name: category.name,
        limit: LIMITS.categoryName,
      });
    }
  }

  if (draft.goal && draft.goal.title.length > LIMITS.goalTitle) {
    return t('onboarding.goalTitleTooLong', { limit: LIMITS.goalTitle });
  }

  if (draft.currentBalance !== null && Math.abs(draft.currentBalance) > LIMITS.moneyAmount) {
    return t('onboarding.balanceTooBig');
  }

  if (draft.monthlyIncome !== null && draft.monthlyIncome > LIMITS.moneyAmount) {
    return t('onboarding.incomeTooBig');
  }

  return null;
}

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
  const [stepIndex, setStepIndex] = useState(0);
  const [state, setState] = useState<OnboardingState>(INITIAL_ONBOARDING_STATE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** Подсказка после «Пропустить шаг» на последнем шаге: дальше — только «Готово». */
  const [skipNotice, setSkipNotice] = useState(false);
  /** Замок от двойного нажатия «Готово»: state обновляется только после ре-рендера. */
  const submitLock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslation();

  const step = ONBOARDING_STEPS[stepIndex];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === ONBOARDING_STEPS.length - 1;

  function update<K extends keyof OnboardingState>(key: K, value: OnboardingState[K]) {
    setState((current) => ({ ...current, [key]: value }));
  }

  function goBack() {
    setError(null);
    setSkipNotice(false);
    setStepIndex((index) => Math.max(0, index - 1));
  }

  function goNext() {
    setError(null);
    setSkipNotice(false);
    setStepIndex((index) => Math.min(ONBOARDING_STEPS.length - 1, index + 1));
  }

  /**
   * Пропуск очищает поля шага и ведёт дальше — но никогда не завершает онбординг.
   *
   * На последнем шаге это значит «не хочу заполнять цель»: поля чистятся, а
   * запись в базу и переход в приложение остаются за кнопкой «Готово». Раньше
   * «Пропустить» здесь работало как «Готово» и уводило в приложение.
   */
  function skipStep() {
    setState(clearedState(state, step.key));
    if (isLastStep) {
      // Завершать онбординг отсюда нельзя — иначе «Пропустить» и «Готово» были бы
      // одной и той же кнопкой. Подсказываем, что осталось нажать «Готово».
      setSkipNotice(true);
      return;
    }

    setSkipNotice(false);
    goNext();
  }

  async function handleFinish(nextState: OnboardingState = state) {
    // ref-замок, а не только state: два быстрых тапа до ре-рендера создавали
    // две пачки с разными id категорий — дубли в базе.
    if (submitLock.current || isSubmitting) return;

    const draft = buildDraft(nextState);
    const problem = draftProblem(draft, (key, params) => t(key, params));
    if (problem) {
      setError(problem);
      return;
    }

    submitLock.current = true;
    setIsSubmitting(true);
    setError(null);
    try {
      await completeOnboarding(uid, draft);
      // Закрывать онбординг вручную не нужно: подписка на users/{uid} увидит
      // onboardingCompleted: true, и главный экран уберёт этот оверлей.
    } catch (cause) {
      submitLock.current = false;
      setError(toUserMessage(cause, t('onboarding.saveError')));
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
            title={t('onboarding.income.title')}
            subtitle={t('onboarding.income.subtitle')}
            placeholder="2000"
            value={state.monthlyIncome}
            onChange={(monthlyIncome) => update('monthlyIncome', monthlyIncome)}
            currency={state.currency}
          />
        );
      case 'balance':
        return (
          <StepAmount
            title={t('onboarding.balance.title')}
            subtitle={t('onboarding.balance.subtitle')}
            placeholder="500"
            value={state.currentBalance}
            onChange={(currentBalance) => update('currentBalance', currentBalance)}
            currency={state.currency}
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
    <ImageBackground source={pageGradient} style={styles.overlay} resizeMode="stretch">
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.progress}>
            <Text style={styles.progressLabel}>
              {t('onboarding.step', {
                current: stepIndex + 1,
                total: ONBOARDING_STEPS.length,
              })}
            </Text>
            <ProgressBar
              value={(stepIndex + 1) / ONBOARDING_STEPS.length}
              trackColor="rgba(255,255,255,0.72)"
              gradient
            />
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.card}>{renderStep()}</View>
          </ScrollView>

          <View style={styles.actions}>
            {error ? (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}

            {skipNotice ? (
              <Text style={styles.notice} accessibilityLiveRegion="polite">
                {t('onboarding.skipGoalNotice')}
              </Text>
            ) : null}

            {step.skippable ? (
              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={skipStep}
                style={({ pressed }) => [
                  styles.skip,
                  isSubmitting && styles.skipDisabled,
                  pressed && styles.skipPressed,
                ]}>
                <Text style={styles.skipText}>{t('onboarding.skip')}</Text>
              </Pressable>
            ) : null}

            <View style={styles.buttons}>
              {!isFirstStep ? (
                <Button
                  label={t('onboarding.back')}
                  variant="outline"
                  disabled={isSubmitting}
                  onPress={goBack}
                  style={styles.button}
                />
              ) : null}

              <Button
                label={isLastStep ? t('onboarding.done') : t('onboarding.next')}
                loading={isSubmitting}
                onPress={isLastStep ? () => void handleFinish() : goNext}
                style={styles.button}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: design.page,
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  progress: {
    gap: 8,
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  progressLabel: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 13,
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
  },
  card: {
    padding: 18,
    borderRadius: 24,
    backgroundColor: design.surface,
    ...cardShadow,
  },
  actions: {
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 8,
  },
  buttons: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
  },
  skip: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: design.border,
    backgroundColor: design.surface,
  },
  skipDisabled: {
    opacity: 0.45,
  },
  skipPressed: {
    opacity: 0.85,
  },
  skipText: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  error: {
    color: design.red,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  notice: {
    color: design.card,
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});
