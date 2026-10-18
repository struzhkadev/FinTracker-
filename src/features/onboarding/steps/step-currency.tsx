import { Pressable, StyleSheet, Text, View } from 'react-native';

import { StepShell } from '@/features/onboarding/steps/shared';
import { CURRENCIES } from '@/features/finance/currencies';
import { useTranslation } from '@/i18n';
import { spacing, useTheme } from '@/theme';

type StepCurrencyProps = {
  value: string;
  onChange: (code: string) => void;
};

/** Шаг 1: валюта. Обязательный — без неё суммы не отформатировать. */
export function StepCurrency({ value, onChange }: StepCurrencyProps) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <StepShell
      title="Валюта"
      subtitle="В ней будут отображаться все суммы. Позже можно сменить в настройках.">
      <View style={styles.list}>
        {CURRENCIES.map((currency) => {
          const selected = currency.code === value;

          return (
            <Pressable
              key={currency.code}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(currency.code)}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: selected ? theme.primary : theme.surface,
                  borderColor: selected ? theme.primary : theme.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}>
              <View
                style={[
                  styles.symbol,
                  { backgroundColor: selected ? 'rgba(255,255,255,0.2)' : theme.background },
                ]}>
                <Text style={[styles.symbolText, { color: selected ? theme.onPrimary : theme.text }]}>
                  {currency.symbol}
                </Text>
              </View>

              <View style={styles.text}>
                <Text style={[styles.name, { color: selected ? theme.onPrimary : theme.text }]}>
                  {t(currency.nameKey)}
                </Text>
                <Text
                  style={[
                    styles.code,
                    { color: selected ? 'rgba(255,255,255,0.82)' : theme.textMuted },
                  ]}>
                  {currency.code}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </StepShell>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: spacing.md,
  },
  symbol: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbolText: {
    fontSize: 17,
    fontWeight: '700',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
  },
  code: {
    fontSize: 13,
  },
});
