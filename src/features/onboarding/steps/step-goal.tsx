import { StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { TextField } from '@/components/text-field';
import { StepLabel, StepShell } from '@/features/onboarding/steps/shared';
import { findCurrency } from '@/features/finance/currencies';
import { addMonths, formatIsoDate, toIsoDate } from '@/features/finance/model';
import { GOAL_DEADLINE_OPTIONS, type GoalDraft } from '@/features/onboarding/types';
import { spacing, useTheme } from '@/theme';

type StepGoalProps = {
  value: GoalDraft;
  onChange: (value: GoalDraft) => void;
  currency: string;
};

/** Шаг 5: первая цель накоплений. */
export function StepGoal({ value, onChange, currency }: StepGoalProps) {
  const theme = useTheme();
  const symbol = findCurrency(currency)?.symbol ?? currency;
  const deadline = toIsoDate(addMonths(new Date(), value.deadlineMonths));

  return (
    <StepShell
      title="Первая цель"
      subtitle="На что копите? На главном экране появится прогресс-бар.">
      <TextField
        label="Название"
        value={value.title}
        onChangeText={(title) => onChange({ ...value, title })}
        placeholder="Например, Отпуск"
        returnKeyType="next"
      />

      <TextField
        label={`Сколько нужно накопить, ${symbol}`}
        value={value.targetAmount}
        onChangeText={(targetAmount) => onChange({ ...value, targetAmount })}
        placeholder="3000"
        keyboardType="decimal-pad"
        returnKeyType="done"
      />

      <View style={styles.group}>
        <StepLabel>Срок</StepLabel>
        <View style={styles.chips}>
          {GOAL_DEADLINE_OPTIONS.map((option) => (
            <Chip
              key={option.months}
              label={option.label}
              selected={value.deadlineMonths === option.months}
              onPress={() => onChange({ ...value, deadlineMonths: option.months })}
            />
          ))}
        </View>
        <Text style={[styles.hint, { color: theme.textMuted }]}>
          Накопить к {formatIsoDate(deadline)}
        </Text>
      </View>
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
  hint: {
    fontSize: 13,
  },
});
