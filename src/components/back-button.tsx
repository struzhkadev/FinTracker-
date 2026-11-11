/**
 * Кнопка «Назад» для экранов-форм и подстраниц.
 *
 * Тёмно-синяя плашка со скруглением и белой стрелкой — тот же вид, что на
 * «Балансе» и в формах записи. Иконка из набора Feather, не текстовая «←».
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';

import { cardShadow, design } from '@/theme/design';

type BackButtonProps = {
  onPress: () => void;
  label: string;
};

export function BackButton({ onPress, label }: BackButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Feather name="arrow-left" size={20} color={design.surface} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.card,
    ...cardShadow,
  },
  pressed: {
    opacity: 0.8,
  },
});
