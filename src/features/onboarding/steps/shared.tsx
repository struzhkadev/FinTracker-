import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { spacing, useTheme } from '@/theme';

type StepShellProps = PropsWithChildren<{
  title: string;
  subtitle: string;
}>;

/** Шапка шага онбординга: одинаковый заголовок и пояснение для всех шагов. */
export function StepShell({ title, subtitle, children }: StepShellProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>{subtitle}</Text>
      </View>
      {children}
    </View>
  );
}

/** Подпись над группой элементов внутри шага. */
export function StepLabel({ children }: PropsWithChildren) {
  const theme = useTheme();

  return <Text style={[styles.label, { color: theme.textMuted }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
  },
});
