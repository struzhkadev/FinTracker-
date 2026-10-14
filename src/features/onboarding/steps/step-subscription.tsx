import { StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { TextField } from '@/components/text-field';
import { StepLabel, StepShell } from '@/features/onboarding/steps/shared';
import { findCurrency } from '@/features/finance/currencies';
import {
  SUBSCRIPTION_PERIODS,
  addDays,
  formatIsoDate,
  periodDays,
  toIsoDate,
} from '@/features/finance/model';
import type { SubscriptionDraft } from '@/features/onboarding/types';
import { spacing, useTheme } from '@/theme';

type StepSubscriptionProps = {
  value: SubscriptionDraft;
  onChange: (value: SubscriptionDraft) => void;
  currency: string;
};

/**
 * Шаг 6: первая подписка.
 *
 * Дату списания не спрашиваем: на онбординге достаточно периода — считаем
 * ближайшее списание от сегодня, а точную дату пользователь уточнит в разделе подписок.
 */
export function StepSubscription({ value, onChange, currency }: StepSubscriptionProps) {
  const theme = useTheme();
  const symbol = findCurrency(currency)?.symbol ?? currency;
  const nextPayment = toIsoDate(addDays(new Date(), periodDays(value.period)));

  return (
    <StepShell
      title="Первая подписка"
      subtitle="Если есть — добавим и покажем, когда следующее списание.">
      <TextField
        label="Название"
        value={value.title}
        onChangeText={(title) => onChange({ ...value, title })}
        placeholder="Например, Netflix"
        returnKeyType="next"
      />

      <TextField
        label={`Стоимость, ${symbol}`}
        value={value.amount}
        onChangeText={(amount) => onChange({ ...value, amount })}
        placeholder="15"
        keyboardType="decimal-pad"
        returnKeyType="done"
      />

      <View style={styles.group}>
        <StepLabel>Как часто списывается</StepLabel>
        <View style={styles.chips}>
          {SUBSCRIPTION_PERIODS.map((period) => (
            <Chip
              key={period.value}
              label={period.label}
              selected={value.period === period.value}
              onPress={() => onChange({ ...value, period: period.value })}
            />
          ))}
        </View>
      </View>

      <View
        style={[styles.notice, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.noticeTitle, { color: theme.text }]}>
          Ближайшее списание: {formatIsoDate(nextPayment)}
        </Text>
        <Text style={[styles.noticeText, { color: theme.textMuted }]}>
          Дату можно будет уточнить в разделе «Подписки».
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
  notice: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.xs,
  },
  noticeTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  noticeText: {
    fontSize: 13,
    lineHeight: 18,
  },
});
