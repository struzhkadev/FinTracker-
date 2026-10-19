import { Slot, usePathname, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { MessageDialog } from '@/components/message-dialog';
import { AppToast } from '@/components/toast';
import { AppTabBar } from '@/components/tab-bar';
import { OnboardingFlow } from '@/features/onboarding/onboarding-flow';
import { useSubscriptionCharges } from '@/features/subscriptions/use-subscription-charges';
import { subscribeToUserProfile } from '@/features/user/user-document';
import { toUserMessage } from '@/lib/errors';
import { useAuthStore } from '@/store/auth-store';
import { reportSyncError, useSyncErrorStore } from '@/store/sync-error-store';
import { palette } from '@/theme/palette';

/** Вкладки: по ним переходят `replace`, поэтому истории у них нет. */
const TAB_ROUTES = new Set(['/', '/analytics', '/balance', '/subscriptions', '/profile']);

/**
 * Состояние онбординга.
 *
 * `loading` — профиль ещё не пришёл; `pending` — онбординг не пройден;
 * `done` — пройден; `error` — профиль не удалось прочитать.
 */
type OnboardingState = 'loading' | 'pending' | 'done' | 'error';

/**
 * Группа экранов авторизованного пользователя.
 *
 * Нижняя навигация живёт здесь, а `Slot` рендерит текущий маршрут. Этот вариант
 * вместо стека даёт мгновенное переключение вкладок без анимации перехода и без
 * истории: по вкладкам ходят через `replace`, поэтому «назад» их не листает.
 *
 * Онбординг тоже живёт здесь, а не на главной: пока он не пройден, оверлей
 * накрывает **любой** маршрут. Иначе пользователь, попавший на `/balance` по
 * прямой ссылке (или восстановив маршрут), видел экран без навигации и без
 * возможности завершить настройку.
 */
export default function AppLayout() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const pathname = usePathname();
  const router = useRouter();
  const [onboarding, setOnboarding] = useState<OnboardingState>('loading');
  /**
   * Ошибки синхронизации со всех экранов: запись могла быть отклонена сервером
   * уже после того, как форма закрылась, и локальный диалог её бы не показал.
   */
  const syncError = useSyncErrorStore((state) => state.message);
  const syncErrorTitle = useSyncErrorStore((state) => state.title);
  const dismissSyncError = useSyncErrorStore((state) => state.dismiss);

  // Списания подписок дописываются в журнал расходов: подписка — такая же
  // трата, как остальные, и баланс должен её учитывать.
  useSubscriptionCharges(uid);

  useEffect(() => {
    if (!uid) return;

    return subscribeToUserProfile(
      uid,
      (snapshot) => {
        setOnboarding(snapshot.profile?.onboardingCompleted === true ? 'done' : 'pending');
      },
      (error: unknown) => {
        // Профиль не прочитался — показать онбординг нельзя, но и оставлять
        // человека без навигации тоже: пусть пользуется приложением, ошибку
        // покажем диалогом.
        setOnboarding('error');
        reportSyncError(toUserMessage(error, 'Не удалось загрузить профиль.'));
      },
    );
  }, [uid]);

  /**
   * Системная кнопка «Назад».
   *
   * Вкладки переключаются через `replace`, поэтому в истории их нет, и раньше
   * back с «Аналитики» или «Профиля» закрывал приложение. Теперь с вкладки
   * возвращаемся на Главную, а с Главной отдаём событие системе (выход).
   * На pushed-экранах (формы, детали) обработчик молчит — там работает стек.
   */
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!TAB_ROUTES.has(pathname) || pathname === '/') return false;
      router.replace('/');
      return true;
    });

    return () => subscription.remove();
  }, [pathname, router]);

  // Панель показываем, когда онбординг пройден. При ошибке чтения профиля тоже
  // показываем: заблокировать навигацию из-за сбоя сети хуже, чем пустить внутрь.
  const showTabBar = onboarding === 'done' || onboarding === 'error';

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <Slot />
      </View>
      {showTabBar ? <AppTabBar /> : null}

      {onboarding === 'pending' && uid ? <OnboardingFlow uid={uid} /> : null}

      <AppToast />

      <MessageDialog
        visible={syncError !== null}
        title={syncErrorTitle}
        message={syncError ?? ''}
        onClose={dismissSyncError}
      />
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
