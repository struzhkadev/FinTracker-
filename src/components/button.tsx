import { ActivityIndicator, Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';

import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type ButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'outline';
  style?: ViewStyle;
};

/**
 * Кнопка в стиле макета: тёмно-синяя основная и белая с рамкой второстепенная.
 * Высота 52, скругление 14 — как у кнопок «Сохранить» в формах приложения.
 */
export function Button({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  style,
}: ButtonProps) {
  const isPrimary = variant === 'primary';
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        isPrimary ? styles.primary : styles.outline,
        isDisabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={isPrimary ? design.surface : design.card} />
      ) : (
        <Text style={[styles.label, isPrimary ? styles.primaryLabel : styles.outlineLabel]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  primary: {
    borderColor: design.card,
    backgroundColor: design.card,
  },
  outline: {
    borderColor: design.border,
    backgroundColor: design.surface,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  primaryLabel: {
    color: design.surface,
  },
  outlineLabel: {
    color: design.ink,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.85,
  },
});
