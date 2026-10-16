import { Slot } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppTabBar } from '@/components/tab-bar';
import { useSubscriptionCharges } from '@/features/subscriptions/use-subscription-charges';
import { subscribeToUserProfile } from '@/features/user/user-document';
import { useAuthStore } from '@/store/auth-store';
import { palette } from '@/theme/palette';

/**
 * Группа экранов авторизованного пользователя.
 *
 * Нижняя навигация живёт здесь, а `Slot` рендерит текущий маршрут. Этот вариант
 * вместо стека даёт мгновенное переключение вкладок без анимации перехода и без
 * истории: по вкладкам ходят через `replace`, поэтому «назад» их не листает.
 *
 * Пока онбординг не пройден, панель скрыта: иначе с середины онбординга можно
 * было бы уйти на другую вкладку и оставить профиль недонастроенным.
 */
export default function AppLayout() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  /**
   * null — профиль ещё не пришёл. Панель в этот момент тоже скрыта, иначе она
   * мелькала бы у тех, кто онбординг ещё не проходил.
   */
  const [isOnboardingDone, setIsOnboardingDone] = useState<boolean | null>(null);

  // Списания подписок дописываются в журнал расходов: подписка — такая же
  // трата, как остальные, и баланс должен её учитывать.
  useSubscriptionCharges(uid);

  useEffect(() => {
    if (!uid) return;

    return subscribeToUserProfile(uid, (snapshot) => {
      setIsOnboardingDone(snapshot.profile?.onboardingCompleted === true);
    });
  }, [uid]);

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <Slot />
      </View>
      {isOnboardingDone ? <AppTabBar /> : null}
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
