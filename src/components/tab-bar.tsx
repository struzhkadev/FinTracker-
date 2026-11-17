import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabIcon, type TabIconName } from '@/components/tab-icons';
import { useTranslation, type TranslationKey } from '@/i18n';
import { design } from '@/theme/design';

/** Высота панели и диаметр стеклянного круга под активной вкладкой. */
const TRAY = 64;
const CIRCLE = 76;
/** Отступы плавающей панели от краёв экрана. */
const MARGIN_H = 16;
const MARGIN_BOTTOM = 8;

type AppTabBarProps = {
  /**
   * Представление контента под панелью: на Android `BlurView` размывает только
   * явно указанный таргет, иначе за стеклом остаётся прозрачная плёнка.
   */
  blurTarget?: React.RefObject<View | null>;
};

type TabDefinition = {
  key: string;
  labelKey: TranslationKey;
  icon: TabIconName;
  href: '/' | '/balance' | '/analytics' | '/subscriptions' | '/profile' | null;
  /** Второстепенные экраны, принадлежащие вкладке. */
  owns?: readonly string[];
};

const TABS: readonly TabDefinition[] = [
  {
    key: 'balance',
    labelKey: 'tabs.balance',
    icon: 'wallet',
    href: '/balance',
    owns: ['/add-expense', '/add-income', '/edit-expense', '/edit-income'],
  },
  { key: 'analytics', labelKey: 'tabs.analytics', icon: 'analytics', href: '/analytics' },
  {
    key: 'home',
    labelKey: 'tabs.home',
    icon: 'home',
    href: '/',
    // Цели открываются с Главной (плитка «Цели»), там панель и должна оставаться.
    owns: ['/notifications', '/calculator', '/goals'],
  },
  {
    key: 'subscriptions',
    labelKey: 'tabs.subscriptions',
    icon: 'subscriptions',
    href: '/subscriptions',
    // Детали подписки — логическое продолжение списка: панель остаётся на этой вкладке.
    owns: ['/subscription-profile'],
  },
  {
    key: 'profile',
    labelKey: 'tabs.profile',
    icon: 'profile',
    href: '/profile',
    owns: ['/categories'],
  },
];

const DEFAULT_ACTIVE = 2;

/**
 * Плавающая стеклянная навигация.
 *
 * Панель не приклеена к низу экрана: у неё скруглённые углы и отступы, поэтому
 * вокруг видно градиент страницы. Фон — «жидкое стекло»: `BlurView` размывает
 * то, что под ним, а полупрозрачная белая плёнка делает его светлее. Иконки
 * тёмно-синие; активную обводит такой же стеклянный круг, который больше панели
 * и плавно переезжает при переключении вкладок.
 */
export function AppTabBar({ blurTarget }: AppTabBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const foundIndex = TABS.findIndex(
    (tab) =>
      tab.href === pathname ||
      (tab.owns?.some((route) => pathname === route || pathname.startsWith(`${route}/`)) ?? false),
  );

  const activeIndex = foundIndex === -1 ? DEFAULT_ACTIVE : foundIndex;

  const [progress] = useState(() => new Animated.Value(activeIndex));

  useEffect(() => {
    Animated.spring(progress, {
      toValue: activeIndex,
      useNativeDriver: true,
      friction: 9,
      tension: 80,
    }).start();
  }, [activeIndex, progress]);

  const [centers, setCenters] = useState<number[]>([]);

  // Центр каждого слота меряем по факту: тогда круг садится ровно на иконку
  // независимо от отступов и толщины рамки панели.
  const positions =
    centers.length === TABS.length && centers.every((value) => typeof value === 'number')
      ? centers.map((center) => center - CIRCLE / 2)
      : null;

  const translateX = positions
    ? progress.interpolate({
        inputRange: TABS.map((_, index) => index),
        outputRange: positions,
        extrapolate: 'clamp',
      })
    : 0;

  function openTab(tab: TabDefinition) {
    if (!tab.href) return;
    router.replace(tab.href);
  }

  return (
    <View
      style={[styles.container, { paddingBottom: Math.max(insets.bottom, MARGIN_BOTTOM) }]}
      pointerEvents="box-none">
      <View style={styles.bar}>
        <View style={styles.tray}>
          <BlurView
            style={StyleSheet.absoluteFill}
            intensity={100}
            tint="light"
            blurTarget={blurTarget}
            // На Android нужен явный метод размытия, иначе остаётся плоская плёнка.
            blurMethod="dimezisBlurView"
          />
          <View style={styles.tint} />
        </View>

        {positions ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.circle, { left: 0, transform: [{ translateX }] }]}>
            <BlurView
              style={StyleSheet.absoluteFill}
              intensity={100}
              tint="light"
              blurTarget={blurTarget}
              blurMethod="dimezisBlurView"
            />
            <View style={styles.circleTint} />
          </Animated.View>
        ) : null}

        <View style={styles.row}>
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
                onLayout={(event) => {
                  const { x, width } = event.nativeEvent.layout;
                  setCenters((previous) => {
                    const next = [...previous];
                    next[index] = x + width / 2;
                    return next;
                  });
                }}
                style={({ pressed }) => [styles.slot, pressed && styles.pressed]}>
                <TabIcon
                  name={tab.icon}
                  size={isActive ? 27 : 24}
                  color={isActive ? design.card : '#7E93C4'}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: MARGIN_H,
    paddingTop: 6,
  },
  bar: {
    height: TRAY,
    justifyContent: 'center',
  },
  tray: {
    height: TRAY,
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.75)',
  },
  /** Полупрозрачная белая плёнка поверх размытия. */
  tint: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    // Тройная прозрачность относительно прежнего 0.10: стекло почти не
    // забеливает контент, читаемость держит размытие.
    backgroundColor: 'rgba(255,255,255,0.033)',
  },
  circle: {
    position: 'absolute',
    top: (TRAY - CIRCLE) / 2,
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.85)',
    shadowColor: design.card,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  circleTint: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.013)',
  },
  row: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: TRAY,
    flexDirection: 'row',
    alignItems: 'center',
  },
  slot: {
    flex: 1,
    height: TRAY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
