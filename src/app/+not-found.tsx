import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { useTranslation } from '@/i18n';
import { spacing, useTheme } from '@/theme';

export default function NotFoundScreen() {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.body}>
        <Text style={[styles.title, { color: theme.text }]}>{t('notFound.title')}</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          {t('notFound.subtitle')}
        </Text>
      </View>
      <Button label={t('notFound.home')} onPress={() => router.replace('/')} />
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
