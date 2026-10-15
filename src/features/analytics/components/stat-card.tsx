import { StyleSheet, Text, View } from 'react-native';

import { palette, radii, softShadow } from '@/theme/palette';

type StatTone = 'accent' | 'success' | 'warning' | 'danger';

type StatCardProps = {
  label: string;
  value: string;
  hint?: string;
  tone?: StatTone;
};

const TONE_COLORS: Record<StatTone, string> = {
  accent: palette.accent,
  success: palette.success,
  warning: palette.warning,
  danger: palette.danger,
};

/** Крупная цифра отчёта: сумма подписок, прогноз, итог месяца. */
export function StatCard({ label, value, hint, tone = 'accent' }: StatCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, { color: TONE_COLORS[tone] }]} numberOfLines={2}>
        {value}
      </Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 4,
    padding: 16,
    borderRadius: radii.card,
    backgroundColor: palette.card,
    ...softShadow,
  },
  label: {
    color: palette.textMuted,
    fontSize: 13,
  },
  value: {
    fontSize: 28,
    fontWeight: '700',
  },
  hint: {
    color: palette.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
});
