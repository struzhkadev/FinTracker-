/**
 * Строка-карточка профиля: цветная плитка с иконкой, название, подпись и шеврон.
 *
 * Один компонент на четыре блока из макета («Настройки категорий», «Валюта»,
 * «Язык», «Выйти из аккаунта»): так у них одинаковые отступы, высота и радиус,
 * и экран не разъезжается при добавлении новой строки.
 */
import { Feather } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type ActionCardProps = {
  icon: ReactNode;
  /** Фон плитки с иконкой: мягкий цвет своего раздела. */
  tileColor: string;
  title: string;
  subtitle: string;
  onPress: () => void;
};

export function ActionCard({ icon, tileColor, title, subtitle, onPress }: ActionCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={[styles.tile, { backgroundColor: tileColor }]}>{icon}</View>

      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>

      <Feather name="chevron-right" size={20} color={design.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: design.surface,
    shadowColor: design.card,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  pressed: {
    opacity: 0.75,
  },
  tile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 15.5,
  },
  subtitle: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12.5,
  },
});
