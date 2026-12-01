import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import { useTranslation } from '@/i18n';
import {
  formatAmount,
  formatEditableAmount,
  formatEditableSignedAmount,
  parseAmount,
  parseMoney,
  sanitizeAmountInput,
  toCents,
} from '@/lib/format';
import { LIMITS } from '@/lib/limits';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type MoneySheetProps = {
  startingBalance: number | null;
  monthlyIncome: number | null;
  currency: string;
  onClose: () => void;
  onSubmit: (value: { startingBalance: number; monthlyIncome: number | null }) => void;
};

export function MoneySheet({
  startingBalance,
  monthlyIncome,
  currency,
  onClose,
  onSubmit,
}: MoneySheetProps) {
  const { t, language } = useTranslation();
  const [balanceInput, setBalanceInput] = useState(() =>
    startingBalance === null ? '' : formatEditableSignedAmount(startingBalance, language),
  );
  const [incomeInput, setIncomeInput] = useState(() =>
    monthlyIncome === null ? '' : formatEditableAmount(monthlyIncome, language),
  );
  const [error, setError] = useState<string | null>(null);

  function toggleBalanceSign() {
    setBalanceInput((current) =>
      current.startsWith('-') ? current.slice(1) : `-${current}`,
    );
    setError(null);
  }

  function handleSubmit() {
    const balance = parseAmount(balanceInput);
    if (balance === null) {
      setError(t('money.errorBalance'));
      return;
    }

    const roundedBalance = toCents(balance);
    if (Math.abs(roundedBalance) > LIMITS.moneyAmount) {
      setError(
        t('entry.errorAmountTooBig', { amount: formatAmount(LIMITS.moneyAmount, language) }),
      );
      return;
    }

    const income = incomeInput.trim() ? parseMoney(incomeInput) : null;
    if (incomeInput.trim() && income === null) {
      setError(t('money.errorIncome'));
      return;
    }

    const roundedIncome = income === null ? null : toCents(income);
    if (roundedIncome !== null && roundedIncome > LIMITS.moneyAmount) {
      setError(
        t('entry.errorAmountTooBig', { amount: formatAmount(LIMITS.moneyAmount, language) }),
      );
      return;
    }

    onSubmit({ startingBalance: roundedBalance, monthlyIncome: roundedIncome });
  }

  return (
    <BottomSheet onClose={onClose} sheetStyle={styles.sheet}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={false}>
        <Text style={styles.title}>{t('money.title')}</Text>

        <Text style={styles.label}>{t('money.balance')}</Text>
        <View style={styles.inputRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="+/-"
            onPress={toggleBalanceSign}
            style={styles.signToggle}>
            <Text style={styles.signToggleText}>±</Text>
          </Pressable>
          <TextInput
            value={balanceInput}
            onChangeText={(text) => {
              setBalanceInput(sanitizeAmountInput(text, { allowNegative: true }));
              setError(null);
            }}
            placeholder={language === 'en' ? '0.00' : '0,00'}
            placeholderTextColor={design.muted}
            keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'decimal-pad'}
            style={styles.input}
            autoFocus
          />
          <Text style={styles.currency}>{currency}</Text>
        </View>

        <Text style={styles.label}>{t('money.income')}</Text>
        <View style={styles.inputRow}>
          <TextInput
            value={incomeInput}
            onChangeText={(text) => {
              setIncomeInput(sanitizeAmountInput(text));
              setError(null);
            }}
            placeholder={t('money.incomeUnknown')}
            placeholderTextColor={design.muted}
            keyboardType="decimal-pad"
            style={styles.input}
          />
          <Text style={styles.currency}>{currency}</Text>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [styles.action, styles.cancel, pressed && styles.pressed]}>
            <Text style={styles.cancelLabel}>{t('common.cancel')}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={handleSubmit}
            style={({ pressed }) => [styles.action, styles.save, pressed && styles.pressed]}>
            <Text style={styles.saveLabel}>{t('common.save')}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    paddingHorizontal: 0,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },
  content: {
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 6,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 20,
    marginBottom: 6,
  },
  label: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  signToggle: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.tile,
  },
  signToggleText: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 56,
    paddingHorizontal: 16,
    marginBottom: 6,
    borderRadius: 14,
    backgroundColor: design.surface,
    borderWidth: 1,
    borderColor: design.border,
  },
  input: {
    flex: 1,
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 22,
    paddingVertical: 0,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  currency: {
    color: design.muted,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  error: {
    color: design.red,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  action: {
    flex: 1,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  cancel: {
    backgroundColor: design.tile,
  },
  save: {
    backgroundColor: design.card,
  },
  pressed: {
    opacity: 0.85,
  },
  cancelLabel: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  saveLabel: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
});
