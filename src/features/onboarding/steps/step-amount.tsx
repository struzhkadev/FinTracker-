import { StyleSheet, Text, View } from 'react-native';

import { StepShell } from '@/features/onboarding/steps/shared';
import { TextField } from '@/components/text-field';
import { findCurrency } from '@/features/finance/currencies';
import { useTranslation } from '@/i18n';
import { spacing, useTheme } from '@/theme';

type StepAmountProps = {
  title: string;
  subtitle: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  currency: string;
  hint?: string;
};

/**
 * Шаг с одной суммой. Используется дважды: месячный доход и текущий баланс —
 * поля отличаются только текстами.
 */
export function StepAmount({
  title,
  subtitle,
  placeholder,
  value,
  onChange,
  currency,
  hint,
}: StepAmountProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const symbol = findCurrency(currency)?.symbol ?? currency;

  return (
    <StepShell title={title} subtitle={subtitle}>
      <View style={styles.field}>
        <TextField
          label={t('onboarding.amountLabel')}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          keyboardType="decimal-pad"
          returnKeyType="done"
          autoFocus={false}
        />
        <Text style={[styles.symbol, { color: theme.textMuted }]}>
          {t('onboarding.currencyHint', { symbol })}
        </Text>
      </View>

      {hint ? <Text style={[styles.hint, { color: theme.textMuted }]}>{hint}</Text> : null}
    </StepShell>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
  },
  symbol: {
    fontSize: 13,
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
  },
});
