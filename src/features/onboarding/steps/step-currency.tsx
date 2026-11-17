import { Pressable, StyleSheet, Text, View } from 'react-native';

import { StepShell } from '@/features/onboarding/steps/shared';
import { CURRENCIES } from '@/features/finance/currencies';
import { useTranslation } from '@/i18n';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type StepCurrencyProps = {
  value: string;
  onChange: (code: string) => void;
};

/** Шаг 1: валюта. Обязательный — без неё суммы не отформатировать. */
export function StepCurrency({ value, onChange }: StepCurrencyProps) {
  const { t } = useTranslation();

  return (
    <StepShell
      title={t('onboarding.currency.title')}
      subtitle={t('onboarding.currency.subtitle')}>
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
                selected && styles.rowSelected,
                pressed && styles.pressed,
              ]}>
              <View style={[styles.symbol, selected && styles.symbolSelected]}>
                <Text style={[styles.symbolText, selected && styles.symbolTextSelected]}>
                  {currency.symbol}
                </Text>
              </View>

              <View style={styles.text}>
                <Text style={[styles.name, selected && styles.nameSelected]}>
                  {t(currency.nameKey)}
                </Text>
                <Text style={[styles.code, selected && styles.codeSelected]}>{currency.code}</Text>
              </View>

              {selected ? (
                <View style={styles.check}>
                  <Text style={styles.checkText}>✓</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </StepShell>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: design.border,
    backgroundColor: design.tile,
  },
  rowSelected: {
    borderColor: design.card,
    backgroundColor: design.card,
  },
  pressed: {
    opacity: 0.85,
  },
  symbol: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.surface,
  },
  symbolSelected: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  symbolText: {
    color: design.card,
    fontFamily: fonts.bold,
    fontSize: 17,
  },
  symbolTextSelected: {
    color: design.surface,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
  nameSelected: {
    color: design.surface,
  },
  code: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  codeSelected: {
    color: 'rgba(255,255,255,0.75)',
  },
  check: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: design.surface,
  },
  checkText: {
    color: design.card,
    fontFamily: fonts.bold,
    fontSize: 13,
  },
});
