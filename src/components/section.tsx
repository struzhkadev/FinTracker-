import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { spacing, useTheme } from '@/theme';

type SectionProps = PropsWithChildren<{
  title: string;
}>;

/** Заголовок раздела и его содержимое. */
export function Section({ title, children }: SectionProps) {
  const theme = useTheme();

  return (
    <View style={styles.section}>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
  },
});
