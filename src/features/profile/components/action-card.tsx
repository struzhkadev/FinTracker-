import { Feather } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type ActionCardProps = {
  icon: ReactNode;
  tileColor: string;
  title: string;
  subtitle: string;
  disabled?: boolean;
  onPress: () => void;
};

export function ActionCard({
  icon,
  tileColor,
  title,
  subtitle,
  disabled = false,
  onPress,
}: ActionCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}>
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
    ...cardShadow,
  },
  disabled: {
    opacity: 0.6,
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
