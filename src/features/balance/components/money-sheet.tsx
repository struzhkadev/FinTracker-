import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { formatSignedAmount, parseAmount, parseMoney, sanitizeAmountInput } from '@/lib/format';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type MoneySheetProps = {
  /** Начальный остаток из профиля; null — пользователь оставил шаг онбординга пустым. */
  startingBalance: number | null;
  /** Месячный доход; null — не указан. */
  monthlyIncome: number | null;
  currency: string;
  onClose: () => void;
  onSubmit: (value: { startingBalance: number; monthlyIncome: number | null }) => void;
};

/**
 * Шторка «Остаток и доход» — в оформлении макета.
 *
 * Здесь правят две опорные суммы профиля:
 *
 * - **начальный остаток** — то, что ввели в онбординге. Текущий баланс на экране
 *   считается от него (плюс доходы, минус расходы), поэтому уточнять нужно
 *   именно начальную сумму: если бы мы правили итог, те же траты посчитались бы
 *   дважды;
 * - **доход в месяц** — по нему считается «Доступно в этом месяце» на Главной и
 *   прогноз в аналитике. Поле необязательное: без него приложение продолжает
 *   работать, просто эти две цифры не показываются.
 */
export function MoneySheet({
  startingBalance,
  monthlyIncome,
  currency,
  onClose,
  onSubmit,
}: MoneySheetProps) {
  const { t, language } = useTranslation();
  const [balanceInput, setBalanceInput] = useState(() =>
    // Знаковое форматирование: овердрафт (-500) должен остаться минусом,
    // иначе «Сохранить» без правок переворачивало его в плюс.
    startingBalance === null ? '' : formatSignedAmount(startingBalance, language),
  );
  const [incomeInput, setIncomeInput] = useState(() =>
    monthlyIncome === null ? '' : formatSignedAmount(monthlyIncome, language),
  );
  const [error, setError] = useState<string | null>(null);

  function handleSubmit() {
    const balance = parseAmount(balanceInput);
    if (balance === null) {
      setError(t('money.errorBalance'));
      return;
    }

    // Пустой доход — это «не указан», а не ошибка: поле необязательное.
    // Отрицательный план дохода невозможен, поэтому здесь parseMoney, как в онбординге.
    const income = incomeInput.trim() ? parseMoney(incomeInput) : null;
    if (incomeInput.trim() && income === null) {
      setError(t('money.errorIncome'));
      return;
    }

    onSubmit({ startingBalance: balance, monthlyIncome: income });
  }

  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />

          <Text style={styles.title}>{t('money.title')}</Text>

          <Text style={styles.label}>{t('money.balance')}</Text>
          <View style={styles.inputRow}>
            <TextInput
              value={balanceInput}
              onChangeText={(text) => {
                // Остаток бывает отрицательным (овердрафт), но буквы — никогда.
                setBalanceInput(sanitizeAmountInput(text, { allowNegative: true }));
                setError(null);
              }}
              placeholder="0,00"
              placeholderTextColor={design.muted}
              keyboardType="decimal-pad"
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
        </View>
      </View>
    </Modal>
  );
}

/**
 * Разбор суммы живёт в `@/lib/format`: там же им пользуется онбординг, чтобы
 * ноль в «Текущем балансе» не считался пропущенным шагом.
 */

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    gap: 8,
    paddingHorizontal: 20,
    paddingBottom: 26,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: '#F5F8FE',
    ...cardShadow,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginTop: 10,
    marginBottom: 4,
    borderRadius: 2,
    backgroundColor: design.border,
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
    // Без этого Android рисует текст чуть ниже центра поля — цифры «съезжают».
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
