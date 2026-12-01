import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { useTranslation } from '@/i18n';
import { design, spacing } from '@/theme/design';
import { fonts } from '@/theme/fonts';

export default function NotFoundScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.body}>
        <Text style={styles.title}>{t('notFound.title')}</Text>
        <Text style={styles.subtitle}>{t('notFound.subtitle')}</Text>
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
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 20,
  },
  subtitle: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
});
