/**
 * Кнопка «Назад» для экранов-форм.
 *
 * Иконка берётся из `@expo/vector-icons`, а не рисуется текстом: обычный «←»
 * в разных шрифтах выглядел по-разному и выбивался из макета. Плашка белая с
 * мягкой тенью — так она выглядит на макетах «Настройка категорий» и
 * «Уведомления», где лежит прямо на градиенте страницы.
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
      <Feather name="corner-up-left" size={20} color={design.ink} />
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
    backgroundColor: design.surface,
    shadowColor: design.card,
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  pressed: {
    opacity: 0.8,
  },
});
