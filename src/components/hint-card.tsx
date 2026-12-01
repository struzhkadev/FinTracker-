import { Pressable, StyleSheet, Text, View } from 'react-native';

import { design, radii } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type HintCardProps = {
  icon: string;
  text: string;
  actionLabel: string;
  onPress: () => void;
};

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
    borderColor: design.borderSubtle,
    backgroundColor: design.surface,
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
    color: design.textMuted,
    fontFamily: fonts.regular,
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
    color: design.accent,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
});
