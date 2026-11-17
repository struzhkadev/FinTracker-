import { Slot, usePathname, useRouter, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, ImageBackground, StyleSheet, View } from 'react-native';
import { BlurTargetView } from 'expo-blur';

import { MessageDialog } from '@/components/message-dialog';
import { AppToast } from '@/components/toast';
import { AppTabBar } from '@/components/tab-bar';
import { getNotificationsModule } from '@/features/notifications/native';
import { cancelScheduledNotifications, configureNotificationHandler } from '@/features/notifications/service';
import { useNotificationScheduler } from '@/features/notifications/use-notification-scheduler';
import { OnboardingFlow } from '@/features/onboarding/onboarding-flow';
import { useSubscriptionCharges } from '@/features/subscriptions/use-subscription-charges';
import { subscribeToUserProfile } from '@/features/user/user-document';
import { useTranslation } from '@/i18n';
import { toUserMessage } from '@/lib/errors';
import { mmkv } from '@/lib/storage';
import { useAuthStore } from '@/store/auth-store';
import { useConnectionStore } from '@/store/connection-store';
import { reportSyncError, useSyncErrorStore } from '@/store/sync-error-store';
import { useAppFonts } from '@/theme/fonts';
import { design } from '@/theme/design';

import pageGradient from '../../../assets/ui/page-gradient.png';

// Обработчик показывания ставим один раз до первого рендера: без него система
// проглатывает напоминание, пришедшее на открытое приложение.
configureNotificationHandler();

/** Вкладки: по ним переходят `replace`, поэтому истории у них нет. */
const TAB_ROUTES = new Set(['/', '/analytics', '/balance', '/subscriptions', '/profile']);

/** Ключ «этот ответ на уведомление уже обработан». */
const HANDLED_RESPONSE_KEY = 'notif.handledResponse';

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
  const { t } = useTranslation();
  // Rubik грузится из пакета до первого кадра: иначе текст мигнёт системным шрифтом.
  const fontsLoaded = useAppFonts();
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const pathname = usePathname();
  const router = useRouter();
  const [onboarding, setOnboarding] = useState<OnboardingState>('loading');
  /** Контент под панелью: его размывает стеклянный навбар. */
  const contentRef = useRef<View | null>(null);
  /** Единственный флаг напоминаний из профиля. */
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  /** Начальный остаток: нужен, чтобы понять, ушли ли свободные деньги в минус. */
  const [startingBalance, setStartingBalance] = useState<number | null>(null);
  /** Валюта профиля: цели в других валютах не складываем с остатком. */
  const [currency, setCurrency] = useState('BYN');
  /**
   * Ошибки синхронизации со всех экранов: запись могла быть отклонена сервером
   * уже после того, как форма закрылась, и локальный диалог её бы не показал.
   */
  const syncError = useSyncErrorStore((state) => state.message);
  const syncErrorTitle = useSyncErrorStore((state) => state.title);
  const dismissSyncError = useSyncErrorStore((state) => state.dismiss);
  const setOffline = useConnectionStore((state) => state.setOffline);

  // Списания подписок дописываются в журнал расходов: подписка — такая же
  // трата, как остальные, и баланс должен её учитывать.
  useSubscriptionCharges(uid);

  useEffect(() => {
    if (!uid) return;

    return subscribeToUserProfile(
      uid,
      (snapshot) => {
        // Пустой снимок из кэша — это ещё не «профиля нет»: офлайн онбординг
        // показал бы форму поверх существующего пользователя и продублировал
        // категории. Ждём данных с сервера.
        if (snapshot.profile === null && snapshot.fromCache) return;

        // Данные из кэша — сервер недоступен: списки помечают записи часами,
        // а в профиле горит «Офлайн-копия».
        setOffline(snapshot.fromCache);

        setOnboarding(snapshot.profile?.onboardingCompleted === true ? 'done' : 'pending');
        setNotificationsEnabled(snapshot.profile?.notificationsEnabled ?? false);
        setStartingBalance(snapshot.profile?.currentBalance ?? null);
        setCurrency(snapshot.profile?.currency ?? 'BYN');
      },
      (error: unknown) => {
        // Профиль не прочитался — показать онбординг нельзя, но и оставлять
        // человека без навигации тоже: пусть пользуется приложением, ошибку
        // покажем диалогом.
        setOnboarding('error');
        reportSyncError(toUserMessage(error, t('home.profileFailed')));
      },
    );
  }, [uid, t, setOffline]);

  /**
   * Уведомления, выключенные на другом устройстве (или после сброса профиля),
   * не должны продолжать приходить: снимаем расписание, как только увидели
   * выключенный флаг.
   */
  useEffect(() => {
    if (!uid || notificationsEnabled || onboarding !== 'done') return;
    void cancelScheduledNotifications();
  }, [uid, notificationsEnabled, onboarding]);

  /**
   * Напоминания.
   *
   * Планировщик включается только когда человек сам включил уведомления в
   * профиле и онбординг пройден: до этого ни разрешение, ни подписки на данные
   * не нужны.
   */
  useNotificationScheduler(
    uid,
    notificationsEnabled && onboarding === 'done',
    startingBalance,
    currency,
  );

  /**
   * Переход по нажатию на уведомление.
   *
   * Слушаем два случая: приложение было открыто (слушатель) и приложение было
   * закрыто — тогда система отдаёт последний ответ уже после запуска.
   */
  useEffect(() => {
    let isActive = true;
    const notifications = getNotificationsModule();
    if (!notifications) return;

    function goToTarget(target: unknown) {
      if (typeof target !== 'string') return;
      // Вкладки живут без истории, поэтому по ним переходим заменой, как и
      // таббар, — иначе «назад» пришлось бы листать те же экраны.
      if (TAB_ROUTES.has(target)) {
        router.replace(target as Href);
        return;
      }
      router.push(target as Href);
    }

    const subscription = notifications.addNotificationResponseReceivedListener((response) => {
      goToTarget(response.notification.request.content.data?.target);
    });

    void notifications.getLastNotificationResponseAsync().then((response) => {
      if (!isActive || !response) return;

      // `getLastNotificationResponseAsync` отдаёт последний ответ при каждом
      // запуске. Без этой метки приложение после одного нажатия на уведомление
      // открывало бы тот же экран при каждом старте.
      const identifier = response.notification.request.identifier;
      if (mmkv.getString(HANDLED_RESPONSE_KEY) === identifier) return;
      mmkv.set(HANDLED_RESPONSE_KEY, identifier);

      goToTarget(response.notification.request.content.data?.target);
    });

    return () => {
      isActive = false;
      subscription.remove();
    };
  }, [router]);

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

  // Кадр не рисуем, пока шрифт не готов: мигание системным шрифтом заметно.
  if (!fontsLoaded) return null;

  return (
    /**
     * Градиент страницы живёт здесь, а не в каждом экране: иначе его нижняя
     * точка приходится на край контента, а под панелью навигации остаётся
     * ровная подложка — её и было видно светлой полосой под панелью.
     */
    <ImageBackground source={pageGradient} style={styles.root} resizeMode="stretch">
      <BlurTargetView ref={contentRef} style={styles.content}>
        <Slot />
      </BlurTargetView>

      {/* Панель парит над контентом: списки прокручиваются под стеклом. */}
      {showTabBar ? (
        <View style={styles.tabBarLayer} pointerEvents="box-none">
          <AppTabBar blurTarget={contentRef} />
        </View>
      ) : null}

      {onboarding === 'pending' && uid ? <OnboardingFlow uid={uid} /> : null}

      <AppToast />

      <MessageDialog
        visible={syncError !== null}
        title={syncErrorTitle}
        message={syncError ?? ''}
        onClose={dismissSyncError}
      />
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  tabBarLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  root: {
    flex: 1,
    // Цвет-страховка до загрузки картинки; сама подложка — градиент выше.
    backgroundColor: design.page,
  },
  content: {
    flex: 1,
  },
});
