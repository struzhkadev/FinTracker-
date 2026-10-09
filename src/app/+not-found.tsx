import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { spacing, useTheme } from '@/theme';

export default function NotFoundScreen() {
  const theme = useTheme();

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.body}>
        <Text style={[styles.title, { color: theme.text }]}>Страница не найдена</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Такого маршрута в приложении нет.
        </Text>
      </View>
      <Button label="На главную" onPress={() => router.replace('/')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: 'center',
    gap: spacing.lg,
  },
  body: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 14,
  },
});
