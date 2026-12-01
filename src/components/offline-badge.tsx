import { StyleSheet, Text } from 'react-native';

import { useTranslation } from '@/i18n';
import { useConnectionStore } from '@/store/connection-store';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

export function OfflineBadge() {
  const { t } = useTranslation();
  const offline = useConnectionStore((state) => state.offline);
  if (!offline) return null;

  return (
    <Text accessibilityLabel={t('profile.sync.offline')} style={styles.badge}>
      {' '}
      ⌛
    </Text>
  );
}

const styles = StyleSheet.create({
  badge: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
});
