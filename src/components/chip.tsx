import { Pressable, StyleSheet, Text } from 'react-native';

import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type ChipProps = {
  label: string;
  selected?: boolean;
  onPress: () => void;
  disabled?: boolean;
};

/** Выбираемый «тег»: период подписки, срок цели, категория. */
export function Chip({ label, selected = false, onPress, disabled = false }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected ? styles.chipSelected : styles.chipIdle,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 38,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 19,
    borderWidth: 1,
  },
  chipIdle: {
    borderColor: design.border,
    backgroundColor: design.surface,
  },
  chipSelected: {
    borderColor: design.card,
    backgroundColor: design.card,
  },
  label: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  labelSelected: {
    color: design.surface,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.85,
  },
});
