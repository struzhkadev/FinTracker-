import { StyleSheet, Text } from 'react-native';

import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';
import { useConnectionStore } from '@/store/connection-store';

/**
 * Часы рядом с данными, когда сервер недоступен.
 *
 * Показываем ту же метку, что раньше: запись в списке пришла из локальной копии
 * и ещё не подтверждена сервером. В онлайне компонент не рисует ничего.
 */
export function OfflineBadge() {
  const offline = useConnectionStore((state) => state.offline);
  if (!offline) return null;

  return (
    <Text accessibilityLabel="offline" style={styles.badge}>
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
