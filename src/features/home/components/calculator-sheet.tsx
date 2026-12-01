import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import { useTranslation } from '@/i18n';
import type { Language } from '@/i18n/types';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type Operator = '+' | '−' | '×' | '÷';

const MAX_DIGITS = 12;

function toPlain(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '';

  const rounded = Number(value.toFixed(maxDecimals));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function toNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function groupDigits(value: string, language: Language): string {
  const groupSeparator = language === 'en' ? ',' : ' ';
  const decimalSeparator = language === 'en' ? '.' : ',';
  const negative = value.startsWith('-');
  const unsigned = negative ? value.slice(1) : value;
  const [integer, fraction] = unsigned.split('.');
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, groupSeparator);
  const formatted = fraction === undefined ? grouped : `${grouped}${decimalSeparator}${fraction}`;
  return negative ? `−${formatted}` : formatted;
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
  const { t, language } = useTranslation();

  const [input, setInput] = useState('0');
  const [accumulator, setAccumulator] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [overwrite, setOverwrite] = useState(true);
  const [expression, setExpression] = useState('');
  const [isError, setIsError] = useState(false);

  const decimalKey = language === 'en' ? '.' : ',';
  const display = isError ? t('calc.error') : groupDigits(input, language);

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

    setInput((current) => {
      if (current === '0') return digit;
      if (current.replace(/[^0-9]/g, '').length >= MAX_DIGITS) return current;
      return current + digit;
    });
  }

  function pressDecimal() {
    if (isError) {
      reset();
      setInput('0.');
      setOverwrite(false);
      return;
    }

    if (overwrite) {
      setInput('0.');
      setOverwrite(false);
      return;
    }

    setInput((current) => (current.includes('.') ? current : `${current}.`));
  }

  function pressBackspace() {
    if (isError) {
      reset();
      return;
    }

    setOverwrite(false);
    setInput((current) => {
      const next = current.slice(0, -1);
      return next === '' || next === '-' ? '0' : next;
    });
  }

  function pressOperator(next: Operator) {
    if (isError) return;

    const value = toNumber(input);

    if (accumulator === null) {
      setAccumulator(value);
      setExpression(`${groupDigits(toPlain(value, 6), language)} ${next}`);
    } else if (operator && !overwrite) {
      const result = apply(accumulator, value, operator);

      if (!Number.isFinite(result)) {
        setExpression(`${groupDigits(toPlain(accumulator, 6), language)} ${operator} ${groupDigits(toPlain(value, 6), language)} =`);
        setIsError(true);
        return;
      }

      const plainResult = toPlain(result);
      setAccumulator(result);
      setExpression(`${groupDigits(plainResult, language)} ${next}`);
      setInput(plainResult);
    } else {
      setExpression(`${groupDigits(toPlain(accumulator, 6), language)} ${next}`);
    }

    setOperator(next);
    setOverwrite(true);
  }

  function pressEquals() {
    if (isError || accumulator === null || !operator) return;

    const value = toNumber(input);
    const result = apply(accumulator, value, operator);

    setExpression(
      `${groupDigits(toPlain(accumulator, 6), language)} ${operator} ${groupDigits(toPlain(value, 6), language)} =`,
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

  function pressPercent() {
    if (isError) return;

    const value = toNumber(input);
    const pct = value / 100;
    if (accumulator !== null && operator) {
      setExpression(
        `${groupDigits(toPlain(accumulator, 6), language)} ${operator} ${groupDigits(toPlain(value, 6), language)} %`,
      );
    } else {
      setExpression(`${groupDigits(toPlain(value, 6), language)} %`);
    }
    setInput(toPlain(pct, 6));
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
    <BottomSheet onClose={onClose} sheetStyle={styles.sheet}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('calc.title')}</Text>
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
          {renderKey(decimalKey, 'digit', pressDecimal, t('calc.decimal'))}
          {renderKey('=', 'equals', pressEquals, t('calc.equals'))}
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    gap: 10,
    paddingHorizontal: 16,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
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
