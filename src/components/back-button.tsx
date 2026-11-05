/**
 * Кнопка «Назад» для экранов-форм.
 *
 * Иконка берётся из `@expo/vector-icons`, а не рисуется текстом: обычный «←»
 * в разных шрифтах выглядел по-разному и выбивался из макета. Кнопка лежит на
 * тёмно-синей плашке со скруглением — как остальные элементы дизайна.
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';

import { design } from '@/theme/design';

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
  },
  pressed: {
    opacity: 0.8,
  },
});
