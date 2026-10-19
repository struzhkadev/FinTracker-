import { Pressable, StyleSheet, Text, View } from 'react-native';

import { palette, radii } from '@/theme/palette';

type HintCardProps = {
  icon: string;
  /** Короткая мысль: что здесь появится. */
  text: string;
  /** Действие, которое убирает пустоту. */
  actionLabel: string;
  onPress: () => void;
};

/**
 * Подсказка на месте пустого блока.
 *
 * Когда данных нет, блок не исчезает молча: человек не понимает, сломалось
 * приложение или ему пока нечего смотреть. Вместо этого — одна фраза о том, что
 * здесь будет, и действие, которое это «здесь» включает.
 */
export function HintCard({ icon, text, actionLabel, onPress }: HintCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.icon}>{icon}</Text>
        <Text style={styles.text}>{text}</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
        <Text style={styles.actionLabel}>{actionLabel} →</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
    padding: 16,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderStyle: 'dashed',
    borderColor: palette.border,
    backgroundColor: palette.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  icon: {
    fontSize: 18,
  },
  text: {
    flex: 1,
    color: palette.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  action: {
    alignSelf: 'flex-start',
  },
  pressed: {
    opacity: 0.7,
  },
  actionLabel: {
    color: palette.accent,
    fontSize: 14,
    fontWeight: '600',
  },
});
