import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import { StepShell } from '@/features/onboarding/steps/shared';
import { useTranslation } from '@/i18n';
import { sanitizeAmountInput } from '@/lib/format';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type StepAmountProps = {
  title: string;
  subtitle: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  currency: string;
  allowNegative?: boolean;
};

export function StepAmount({
  title,
  subtitle,
  placeholder,
  value,
  onChange,
  currency,
  allowNegative = false,
}: StepAmountProps) {
  const { t } = useTranslation();

  return (
    <StepShell title={title} subtitle={subtitle}>
      <View style={styles.amountBox}>
        <Text style={styles.label}>{t('onboarding.amountLabel')}</Text>
        <View style={styles.amountRow}>
          <TextInput
            value={value}
            onChangeText={(text) => onChange(sanitizeAmountInput(text, { allowNegative }))}
            placeholder={placeholder}
            placeholderTextColor={design.muted}
            keyboardType={
              allowNegative && Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'decimal-pad'
            }
            maxLength={14}
            returnKeyType="done"
            style={styles.input}
          />
          <Text style={styles.currency}>{currency}</Text>
        </View>
      </View>
    </StepShell>
  );
}

const styles = StyleSheet.create({
  amountBox: {
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: design.surface,
    borderWidth: 1,
    borderColor: design.border,
  },
  label: {
    color: design.muted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 32,
    paddingVertical: 4,
  },
  currency: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
});
