import { usePathname, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabIcon, type TabIconName } from '@/components/tab-icons';
import { useTranslation, type TranslationKey } from '@/i18n';
import { palette, radii, softShadow, tileShadow } from '@/theme/palette';

/**
 * Плитка вкладки: квадрат со скруглением, как на макете. Отступы плашки
 * подобраны так, чтобы белые плитки стояли ровно по центру панели.
 */
const TILE = 48;
const TRAY_PADDING = 18;
const TRAY_PADDING_H = 24;
/** Зона нажатия больше плитки: по ней удобнее попадать пальцем. */
const TOUCH = 56;

type TabDefinition = {
  key: string;
  /** Ключ перевода: подпись нужна только для скринридера. */
  labelKey: TranslationKey;
  icon: TabIconName;
  /** Маршрут вкладки. null — вкладка ещё не готова и не нажимается. */
  href: '/' | '/balance' | '/analytics' | '/subscriptions' | '/profile' | null;
  /**
   * Второстепенные экраны, которые открываются «из» этой вкладки: на них панель
   * подсвечивает её, а не Главную.
   */
  owns?: readonly string[];
};

/** Порядок как в макете: «Баланс» слева от «Главной». */
const TABS: readonly TabDefinition[] = [
  {
    key: 'balance',
    labelKey: 'tabs.balance',
    icon: 'wallet',
    href: '/balance',
    owns: ['/goals', '/add-expense', '/add-income', '/edit-expense', '/edit-income'],
  },
  { key: 'analytics', labelKey: 'tabs.analytics', icon: 'analytics', href: '/analytics' },
  { key: 'home', labelKey: 'tabs.home', icon: 'home', href: '/' },
  {
    key: 'subscriptions',
    labelKey: 'tabs.subscriptions',
    icon: 'subscriptions',
    href: '/subscriptions',
  },
  {
    key: 'profile',
    labelKey: 'tabs.profile',
    icon: 'profile',
    href: '/profile',
    owns: ['/categories', '/notifications'],
  },
];

const DEFAULT_ACTIVE = 2;

/**
 * Нижняя навигация.
 *
 * Плашка лежит поверх градиента страницы (`(app)/_layout`) и скруглена сверху:
 * в углах видно продолжение страницы, а не отдельная подложка. Вкладка — белая
 * плитка; активная отличается цветом иконки и поднятой тенью — в макете все
 * плитки белые, поэтому заливкой её не выделяют.
 *
 * Панель стоит в потоке (её высоту занимает контейнер экранов), поэтому
 * списки под неё не прокручиваются.
 */
export function AppTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  // Активная вкладка — та, чей маршрут открыт. Второстепенные экраны (цели,
  // формы, категории) принадлежат своей вкладке и подсвечивают её.
  const foundIndex = TABS.findIndex(
    (tab) =>
      tab.href === pathname ||
      (tab.owns?.some((route) => pathname === route || pathname.startsWith(`${route}/`)) ?? false),
  );
  const activeIndex = foundIndex === -1 ? DEFAULT_ACTIVE : foundIndex;

  function openTab(tab: TabDefinition) {
    if (!tab.href) return;
    router.replace(tab.href);
  }

  return (
    <View style={[styles.tray, { paddingBottom: Math.max(insets.bottom, TRAY_PADDING) }]}>
      {TABS.map((tab, index) => {
        const isActive = index === activeIndex;
        const isDisabled = tab.href === null;

        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityLabel={t(tab.labelKey)}
            accessibilityState={{ selected: isActive, disabled: isDisabled }}
            disabled={isDisabled}
            onPress={() => openTab(tab)}
            style={({ pressed }) => [styles.slot, pressed && styles.pressed]}>
            <View style={[styles.tile, isActive && styles.tileActive]}>
              <TabIcon
                name={tab.icon}
                size={26}
                color={isActive ? palette.navy : palette.navyMuted}
              />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  /**
   * Плашка панели со скруглением верхних углов, как в макете.
   *
   * Под ней лежит градиент страницы из `(app)/_layout`, поэтому в скруглённых
   * углах видно его продолжение, а не белое пятно.
   */
  tray: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: TRAY_PADDING,
    paddingHorizontal: TRAY_PADDING_H,
    backgroundColor: palette.tray,
    borderTopLeftRadius: radii.tray,
    borderTopRightRadius: radii.tray,
  },
  slot: {
    width: TOUCH,
    height: TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.65,
  },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: radii.tile,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.tile,
    ...softShadow,
  },
  tileActive: {
    ...tileShadow,
  },
});
