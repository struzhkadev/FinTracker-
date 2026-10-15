import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { formatAmount } from '@/lib/format';
import { palette, radii, softShadow } from '@/theme/palette';

type StartingBalanceSheetProps = {
  /** Значение из профиля; null — пользователь оставил шаг онбординга пустым. */
  value: number | null;
  currency: string;
  onClose: () => void;
  onSubmit: (value: number) => void;
};

/**
 * Шторка «Уточнить остаток».
 *
 * Правит начальную сумму — ту, что ввели в онбординге. Текущий баланс на
 * экране считается от неё (плюс доходы, минус расходы), поэтому уточнять нужно
 * именно начальный остаток: если бы мы правили итог, те же траты посчитались
 * бы дважды.
 */
export function StartingBalanceSheet({
  value,
  currency,
  onClose,
  onSubmit,
}: StartingBalanceSheetProps) {
  const [input, setInput] = useState(() => (value === null ? '' : formatAmount(value)));
  const [error, setError] = useState<string | null>(null);

  function handleSubmit() {
    const parsed = parseBalance(input);

    if (parsed === null) {
      setError('Введите число — можно 0, если остатка нет.');
      return;
    }

    onSubmit(parsed);
  }

  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Закрыть уточнение остатка"
          onPress={onClose}
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />

          <Text style={styles.title}>Начальный остаток</Text>
          <Text style={styles.hint}>
            Это сумма на момент регистрации. Текущий баланс считается от неё: плюс доходы, минус
            расходы.
          </Text>

          <View style={styles.inputRow}>
            <TextInput
              value={input}
              onChangeText={(text) => {
                setInput(text);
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
 * Разбор суммы для остатка.
 *
 * `parseMoney` здесь не подходит: он отвергает ноль и отрицательные значения, а
 * остаток бывает нулевым, а иногда и минусовым (овердрафт). Плюс нормализуем
 * типографский минус «−», который приходит при вставке из formatted-строки.
 */
function parseBalance(input: string): number | null {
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
    gap: 12,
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
    borderRadius: 2,
    backgroundColor: palette.border,
  },
  title: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '700',
  },
  hint: {
    color: palette.textMuted,
    fontSize: 14,
    lineHeight: 20,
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
  },
  action: {
    flex: 1,
  },
});
