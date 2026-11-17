import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type StepShellProps = PropsWithChildren<{
  title: string;
  subtitle: string;
}>;

/** Шапка шага онбординга: одинаковый заголовок и пояснение для всех шагов. */
export function StepShell({ title, subtitle, children }: StepShellProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      {children}
    </View>
  );
}

/** Подпись над группой элементов внутри шага. */
export function StepLabel({ children }: PropsWithChildren) {
  return <Text style={styles.label}>{children}</Text>;
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  header: {
    gap: 6,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 26,
  },
  subtitle: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  label: {
    color: design.muted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
});
