import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { formatAmount } from '@/lib/format';
import { palette, radii, softShadow } from '@/theme/palette';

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
 * Шторка «Остаток и доход».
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
  const [balanceInput, setBalanceInput] = useState(() =>
    startingBalance === null ? '' : formatAmount(startingBalance),
  );
  const [incomeInput, setIncomeInput] = useState(() =>
    monthlyIncome === null ? '' : formatAmount(monthlyIncome),
  );
  const [error, setError] = useState<string | null>(null);

  function handleSubmit() {
    const balance = parseAmount(balanceInput);
    if (balance === null) {
      setError('Введите остаток числом — можно 0, если остатка нет.');
      return;
    }

    // Пустой доход — это «не указан», а не ошибка: поле необязательное.
    const income = incomeInput.trim() ? parseAmount(incomeInput) : null;
    if (incomeInput.trim() && income === null) {
      setError('Доход не разобрать. Введите число или оставьте поле пустым.');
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
          accessibilityLabel="Закрыть"
          onPress={onClose}
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />

          <Text style={styles.title}>Остаток и доход</Text>

          <Text style={styles.label}>Начальный остаток</Text>
          <View style={styles.inputRow}>
            <TextInput
              value={balanceInput}
              onChangeText={(text) => {
                setBalanceInput(text);
                setError(null);
              }}
              placeholder="0,00"
              placeholderTextColor={palette.textMuted}
              keyboardType="decimal-pad"
              style={styles.input}
              autoFocus
            />
            <Text style={styles.currency}>{currency}</Text>
          </View>
          <Text style={styles.hint}>
            Сумма на момент регистрации. Текущий баланс считается от неё: плюс доходы, минус расходы.
          </Text>

          <Text style={styles.label}>Доход в месяц</Text>
          <View style={styles.inputRow}>
            <TextInput
              value={incomeInput}
              onChangeText={(text) => {
                setIncomeInput(text);
                setError(null);
              }}
              placeholder="не указан"
              placeholderTextColor={palette.textMuted}
              keyboardType="decimal-pad"
              style={styles.input}
            />
            <Text style={styles.currency}>{currency}</Text>
          </View>
          <Text style={styles.hint}>
            Нужен для «Доступно в этом месяце» и прогноза в аналитике. Можно оставить пустым — тогда
            эти две цифры просто не показываются.
          </Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <Button label="Отмена" variant="outline" onPress={onClose} style={styles.action} />
            <Button label="Сохранить" onPress={handleSubmit} style={styles.action} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/**
 * Разбор суммы для остатка и дохода.
 *
 * `parseMoney` здесь не подходит: он отвергает ноль и отрицательные значения, а
 * остаток бывает нулевым, а иногда и минусовым (овердрафт). Плюс нормализуем
 * типографский минус «−», который приходит при вставке из готовой строки.
 */
function parseAmount(input: string): number | null {
  const normalized = input.replace(/\s/g, '').replace(',', '.').replace('−', '-');
  if (!normalized) return null;

  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    gap: 10,
    paddingHorizontal: 20,
    paddingBottom: 28,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: palette.background,
    ...softShadow,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginTop: 10,
    marginBottom: 2,
    borderRadius: 2,
    backgroundColor: palette.border,
  },
  title: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '700',
  },
  label: {
    color: palette.textMuted,
    fontSize: 13,
  },
  hint: {
    color: palette.textMuted,
    fontSize: 12,
    lineHeight: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 56,
    paddingHorizontal: 16,
    borderRadius: radii.button,
    backgroundColor: palette.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  input: {
    flex: 1,
    color: palette.text,
    fontSize: 22,
    fontWeight: '600',
  },
  currency: {
    color: palette.textMuted,
    fontSize: 16,
    fontWeight: '600',
  },
  error: {
    color: palette.danger,
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  action: {
    flex: 1,
  },
});
