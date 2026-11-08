/**
 * Шторка «Калькулятор» — открывается плиткой «Расчёт» на Главной.
 *
 * Обычный арифметический калькулятор в оформлении макета: белая карточка
 * дисплея, клавиши-плитки, синие операторы и зелёная «равно». Сверху — строка
 * выражения, чтобы было видно, из чего получился результат.
 *
 * Под дисплеем три быстрых действия для денежных расчётов: умножить на 12
 * (сколько подписка стоит в год), разделить на 2 (пополам) и снять 10%
 * (скидка). Это не отдельные операции — они применяются к текущему числу сразу.
 */
import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTranslation } from '@/i18n';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type Operator = '+' | '−' | '×' | '÷';

/** Сколько знаков после запятой оставляем: это калькулятор про деньги. */
const PRECISION = 2;

/** Число → строка с запятой и без хвостовых нулей. */
function toPlain(value: number): string {
  if (!Number.isFinite(value)) return '';

  const rounded = Number(value.toFixed(PRECISION));
  return String(rounded).replace('.', ',');
}

/** Строка из поля ввода → число. */
function toNumber(value: string): number {
  const parsed = Number(value.replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Группирует разряды: 1234567 → «1 234 567». */
function groupDigits(value: string): string {
  const [integer, fraction] = value.split(',');
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return fraction === undefined ? grouped : `${grouped},${fraction}`;
}

function apply(left: number, right: number, operator: Operator): number {
  switch (operator) {
    case '+':
      return left + right;
    case '−':
      return left - right;
    case '×':
      return left * right;
    case '÷':
    default:
      return right === 0 ? Number.NaN : left / right;
  }
}

type KeyTone = 'digit' | 'operator' | 'accent' | 'danger' | 'equals';

type CalculatorSheetProps = {
  onClose: () => void;
};

export function CalculatorSheet({ onClose }: CalculatorSheetProps) {
  const { t } = useTranslation();

  /** Текущее число строкой: так ввод не теряет «0,» в процессе. */
  const [input, setInput] = useState('0');
  const [accumulator, setAccumulator] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  /** Следующая цифра начинает новое число — до первого ввода после операции. */
  const [overwrite, setOverwrite] = useState(true);
  /** Строка выражения над результатом: «12 × 3 =». */
  const [expression, setExpression] = useState('');
  const [isError, setIsError] = useState(false);

  const display = isError ? t('calc.error') : groupDigits(input);

  function reset() {
    setInput('0');
    setAccumulator(null);
    setOperator(null);
    setOverwrite(true);
    setExpression('');
    setIsError(false);
  }

  function pressDigit(digit: string) {
    if (isError) {
      reset();
      setInput(digit);
      setOverwrite(false);
      return;
    }

    if (overwrite) {
      setInput(digit);
      setOverwrite(false);
      return;
    }

    setInput((current) => (current === '0' ? digit : current + digit));
  }

  function pressDecimal() {
    if (isError) {
      reset();
      setInput('0,');
      setOverwrite(false);
      return;
    }

    if (overwrite) {
      setInput('0,');
      setOverwrite(false);
      return;
    }

    setInput((current) => (current.includes(',') ? current : `${current},`));
  }

  function pressBackspace() {
    if (isError) {
      reset();
      return;
    }

    setInput((current) => (current.length <= 1 ? '0' : current.slice(0, -1)));
  }

  function pressOperator(next: Operator) {
    if (isError) return;

    const value = toNumber(input);

    if (accumulator === null) {
      setAccumulator(value);
      setExpression(`${groupDigits(toPlain(value))} ${next}`);
    } else if (operator && !overwrite) {
      const result = apply(accumulator, value, operator);

      if (!Number.isFinite(result)) {
        setIsError(true);
        return;
      }

      setAccumulator(result);
      setExpression(`${groupDigits(toPlain(result))} ${next}`);
      setInput(toPlain(result));
    } else {
      // Оператор нажат дважды подряд — просто меняем действие.
      setExpression(`${groupDigits(toPlain(accumulator))} ${next}`);
    }

    setOperator(next);
    setOverwrite(true);
  }

  function pressEquals() {
    if (isError || accumulator === null || !operator) return;

    const value = toNumber(input);
    const result = apply(accumulator, value, operator);

    setExpression(
      `${groupDigits(toPlain(accumulator))} ${operator} ${groupDigits(toPlain(value))} =`,
    );

    if (!Number.isFinite(result)) {
      setIsError(true);
      return;
    }

    setInput(toPlain(result));
    setAccumulator(null);
    setOperator(null);
    setOverwrite(true);
  }

  /** Быстрое действие применяется к текущему числу сразу. */
  function applyQuick(factor: number, label: string) {
    if (isError) return;

    const value = toNumber(input);

    setExpression(`${groupDigits(toPlain(value))} ${label}`);
    setInput(toPlain(value * factor));
    setAccumulator(null);
    setOperator(null);
    setOverwrite(true);
  }

  /** «%» — сотая часть текущего числа, как в обычном калькуляторе. */
  function pressPercent() {
    if (isError) return;

    const value = toNumber(input);
    setExpression(`${groupDigits(toPlain(value))} %`);
    setInput(toPlain(value / 100));
    setOverwrite(true);
  }

  function renderKey(
    label: string,
    tone: KeyTone,
    onPress: () => void,
    accessibilityLabel: string,
    style?: StyleProp<ViewStyle>,
    isIcon = false,
  ) {
    return (
      <Pressable
        key={`${label}-${accessibilityLabel}`}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          styles.key,
          styles[`key_${tone}` as const],
          style,
          pressed && styles.keyPressed,
        ]}>
        {isIcon ? (
          <Text style={[styles.keyIcon, styles[`keyLabel_${tone}` as const]]}>⌫</Text>
        ) : (
          <Text style={[styles.keyLabel, styles[`keyLabel_${tone}` as const]]}>{label}</Text>
        )}
      </Pressable>
    );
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

          <View style={styles.header}>
            <Text style={styles.title}>{t('calc.title')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => [styles.close, pressed && styles.keyPressed]}>
              <Text style={styles.closeIcon}>×</Text>
            </Pressable>
          </View>

          <View style={styles.display}>
            <Text style={styles.expression} numberOfLines={1}>
              {expression}
            </Text>
            <Text
              style={[styles.result, isError && styles.resultError]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}>
              {display}
            </Text>
          </View>

          <View style={styles.quickRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('calc.quickYear')}
              onPress={() => applyQuick(12, '× 12')}
              style={({ pressed }) => [styles.quick, pressed && styles.keyPressed]}>
              <Text style={styles.quickLabel}>× 12</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('calc.quickHalf')}
              onPress={() => applyQuick(0.5, '÷ 2')}
              style={({ pressed }) => [styles.quick, pressed && styles.keyPressed]}>
              <Text style={styles.quickLabel}>÷ 2</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('calc.quickDiscount')}
              onPress={() => applyQuick(0.9, '− 10%')}
              style={({ pressed }) => [styles.quick, pressed && styles.keyPressed]}>
              <Text style={styles.quickLabel}>− 10%</Text>
            </Pressable>
          </View>

          <View style={styles.pad}>
            <View style={styles.padRow}>
              {renderKey('C', 'danger', reset, t('calc.clear'))}
              {renderKey('⌫', 'operator', pressBackspace, t('calc.backspace'), undefined, true)}
              {renderKey('%', 'operator', pressPercent, t('calc.percent'))}
              {renderKey(
                '÷',
                operator === '÷' && overwrite ? 'accent' : 'operator',
                () => pressOperator('÷'),
                t('calc.divide'),
              )}
            </View>

            <View style={styles.padRow}>
              {renderKey('7', 'digit', () => pressDigit('7'), '7')}
              {renderKey('8', 'digit', () => pressDigit('8'), '8')}
              {renderKey('9', 'digit', () => pressDigit('9'), '9')}
              {renderKey(
                '×',
                operator === '×' && overwrite ? 'accent' : 'operator',
                () => pressOperator('×'),
                t('calc.multiply'),
              )}
            </View>

            <View style={styles.padRow}>
              {renderKey('4', 'digit', () => pressDigit('4'), '4')}
              {renderKey('5', 'digit', () => pressDigit('5'), '5')}
              {renderKey('6', 'digit', () => pressDigit('6'), '6')}
              {renderKey(
                '−',
                operator === '−' && overwrite ? 'accent' : 'operator',
                () => pressOperator('−'),
                t('calc.subtract'),
              )}
            </View>

            <View style={styles.padRow}>
              {renderKey('1', 'digit', () => pressDigit('1'), '1')}
              {renderKey('2', 'digit', () => pressDigit('2'), '2')}
              {renderKey('3', 'digit', () => pressDigit('3'), '3')}
              {renderKey(
                '+',
                operator === '+' && overwrite ? 'accent' : 'operator',
                () => pressOperator('+'),
                t('calc.add'),
              )}
            </View>

            <View style={styles.padRow}>
              {renderKey('0', 'digit', () => pressDigit('0'), '0', styles.keyWide)}
              {renderKey(',', 'digit', pressDecimal, t('calc.decimal'))}
              {renderKey('=', 'equals', pressEquals, t('calc.equals'))}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 20,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: '#F5F8FE',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginTop: 10,
    borderRadius: 2,
    backgroundColor: design.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 20,
  },
  close: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: design.tile,
  },
  closeIcon: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 20,
    lineHeight: 22,
  },
  display: {
    justifyContent: 'flex-end',
    gap: 6,
    minHeight: 116,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: design.surface,
  },
  expression: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 14,
    textAlign: 'right',
  },
  result: {
    color: design.card,
    fontFamily: fonts.bold,
    fontSize: 40,
    letterSpacing: -1,
    textAlign: 'right',
  },
  resultError: {
    color: design.red,
    fontSize: 26,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quick: {
    flex: 1,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: design.tile,
  },
  quickLabel: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  pad: {
    gap: 8,
  },
  padRow: {
    flexDirection: 'row',
    gap: 8,
  },
  key: {
    flex: 1,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  keyWide: {
    flex: 2,
  },
  keyPressed: {
    opacity: 0.7,
  },
  key_digit: {
    backgroundColor: design.surface,
  },
  key_operator: {
    backgroundColor: design.tile,
  },
  key_accent: {
    backgroundColor: design.card,
  },
  key_danger: {
    backgroundColor: design.surface,
  },
  key_equals: {
    backgroundColor: design.green,
  },
  keyLabel: {
    fontFamily: fonts.semibold,
    fontSize: 22,
  },
  keyIcon: {
    fontFamily: fonts.regular,
    fontSize: 20,
  },
  keyLabel_digit: {
    color: design.ink,
  },
  keyLabel_operator: {
    color: design.card,
  },
  keyLabel_accent: {
    color: design.surface,
  },
  keyLabel_danger: {
    color: design.red,
  },
  keyLabel_equals: {
    color: design.surface,
  },
});
