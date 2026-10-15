import { Slot } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppTabBar } from '@/components/tab-bar';
import { palette } from '@/theme/palette';

/**
 * Группа экранов авторизованного пользователя.
 *
 * Нижняя навигация живёт здесь, а `Slot` рендерит текущий маршрут. Этот вариант
 * вместо стека даёт мгновенное переключение вкладок без анимации перехода и без
 * истории: по вкладкам ходят через `replace`, поэтому «назад» их не листает.
 */
export default function AppLayout() {
  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <Slot />
      </View>
      <AppTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.background,
  },
  content: {
    flex: 1,
  },
});
