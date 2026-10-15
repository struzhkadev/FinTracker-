import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { spacing, useTheme } from '@/theme';

type ScreenProps = PropsWithChildren<{
  contentStyle?: StyleProp<ViewStyle>;
  /**
   * Какие безопасные отступы учитывать. По умолчанию сверху и снизу;
   * на экранах с нижней навигацией снизу отступ уже занят панелью,
   * поэтому там передают `['top']`.
   */
  edges?: readonly Edge[];
}>;

/** Базовая обёртка экрана: фон из темы, безопасные отступы, единые поля. */
export function Screen({ children, contentStyle, edges = ['top', 'bottom'] }: ScreenProps) {
  const theme = useTheme();

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={[styles.content, contentStyle]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
});
