import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CalendarSheet } from '@/components/calendar-sheet';
import { Chip } from '@/components/chip';
import { TextField } from '@/components/text-field';
import { currencySymbol } from '@/features/finance/currencies';
import { addMonths, toIsoDate } from '@/features/finance/model';
import { StepLabel, StepShell } from '@/features/onboarding/steps/shared';
import { GOAL_DEADLINE_OPTIONS, type GoalDraft } from '@/features/onboarding/types';
import { useTranslation } from '@/i18n';
import { fromIsoDate } from '@/lib/date';
import { formatFullDate, sanitizeAmountInput } from '@/lib/format';
import { LIMITS } from '@/lib/limits';
import { spacing } from '@/theme/design';

type StepGoalProps = {
  value: GoalDraft;
  onChange: (value: GoalDraft) => void;
  currency: string;
};

export function StepGoal({ value, onChange, currency }: StepGoalProps) {
  const { t, language } = useTranslation();
  const symbol = currencySymbol(currency);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const [today] = useState(() => new Date());

  const options = GOAL_DEADLINE_OPTIONS.map((option) => ({
    ...option,
    deadline: toIsoDate(addMonths(today, option.months)),
  }));
  const isPreset = options.some((option) => option.deadline === value.deadline);

  return (
    <StepShell
      title={t('onboarding.goal.title')}
      subtitle={t('onboarding.goal.subtitle')}>
      <TextField
        label={t('onboarding.goal.nameLabel')}
        value={value.title}
        onChangeText={(title) => onChange({ ...value, title })}
        placeholder={t('onboarding.goal.namePlaceholder')}
        maxLength={LIMITS.goalTitle}
        returnKeyType="next"
      />

      <TextField
        label={t('onboarding.goal.amountLabel', { symbol })}
        value={value.targetAmount}
        onChangeText={(targetAmount) =>
          onChange({ ...value, targetAmount: sanitizeAmountInput(targetAmount) })
        }
        placeholder="3000"
        keyboardType="decimal-pad"
        maxLength={12}
        returnKeyType="done"
      />

      <View style={styles.group}>
        <StepLabel>{t('onboarding.goal.deadlineLabel')}</StepLabel>
        <View style={styles.chips}>
          {options.map((option) => (
            <Chip
              key={option.months}
              label={t(option.labelKey)}
              selected={value.deadline === option.deadline}
              onPress={() => onChange({ ...value, deadline: option.deadline })}
            />
          ))}

          <Chip
            label={
              isPreset
                ? `📅 ${t('onboarding.goal.otherDate')}`
                : `📅 ${formatFullDate(fromIsoDate(value.deadline) ?? today, language)}`
            }
            selected={!isPreset}
            onPress={() => setIsCalendarOpen(true)}
          />
        </View>
      </View>

      {isCalendarOpen ? (
        <CalendarSheet
          value={fromIsoDate(value.deadline) ?? today}
          minDate={today}
          onClose={() => setIsCalendarOpen(false)}
          onSelect={(date) => {
            onChange({ ...value, deadline: toIsoDate(date) });
            setIsCalendarOpen(false);
          }}
        />
      ) : null}
    </StepShell>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
