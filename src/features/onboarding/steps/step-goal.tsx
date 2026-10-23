import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CalendarSheet } from '@/components/calendar-sheet';
import { Chip } from '@/components/chip';
import { TextField } from '@/components/text-field';
import { StepLabel, StepShell } from '@/features/onboarding/steps/shared';
import { findCurrency } from '@/features/finance/currencies';
import { addMonths, toIsoDate } from '@/features/finance/model';
import { GOAL_DEADLINE_OPTIONS, type GoalDraft } from '@/features/onboarding/types';
import { useTranslation } from '@/i18n';
import { formatFullDate } from '@/lib/format';
import { LIMITS } from '@/lib/limits';
import { spacing, useTheme } from '@/theme';

type StepGoalProps = {
  value: GoalDraft;
  onChange: (value: GoalDraft) => void;
  currency: string;
};

/** Шаг 5: первая цель накоплений. */
export function StepGoal({ value, onChange, currency }: StepGoalProps) {
  const theme = useTheme();
  const { t, language } = useTranslation();
  const symbol = findCurrency(currency)?.symbol ?? currency;
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  // «Сегодня» фиксируем на момент открытия шага: варианты срока не должны
  // пересчитываться на каждый рендер.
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
        onChangeText={(targetAmount) => onChange({ ...value, targetAmount })}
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

          {/* Свой срок: календарь на JS, чтобы не тянуть нативный модуль. */}
          <Chip
            label={
              isPreset
                ? `📅 ${t('onboarding.goal.otherDate')}`
                : `📅 ${formatFullDate(fromIsoDate(value.deadline, today), language)}`
            }
            selected={!isPreset}
            onPress={() => setIsCalendarOpen(true)}
          />
        </View>

        <Text style={[styles.hint, { color: theme.textMuted }]}>
          {t('onboarding.goal.dueTo', {
            date: formatFullDate(fromIsoDate(value.deadline, today), language),
          })}
        </Text>
      </View>

      {isCalendarOpen ? (
        <CalendarSheet
          value={fromIsoDate(value.deadline, today)}
          // Цель ставят на будущее, поэтому прошлые дни не предлагаем.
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

/** «2026-11-11» → Date, чтобы календарь открылся на уже выбранном сроке. */
function fromIsoDate(iso: string, fallback: Date): Date {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return fallback;

  // Полдень вместо полуночи: при переводе в UTC дата не «уедет» на сутки назад.
  return new Date(year, month - 1, day, 12);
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
