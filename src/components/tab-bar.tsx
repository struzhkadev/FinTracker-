import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabIcon, type TabIconName } from '@/components/tab-icons';
import { useTranslation, type TranslationKey } from '@/i18n';
import { cardShadow, design } from '@/theme/design';
import { palette, radii } from '@/theme/palette';

/** Высота плашки панели и её внутренние отступы. */
const TRAY_PADDING = 14;
const TRAY_PADDING_H = 16;
/** Зона нажатия: по ней удобнее попадать пальцем, чем по иконке. */
const TOUCH = 56;
/** Тёмно-синий круг под активной вкладкой. */
const CIRCLE = 52;

type TabDefinition = {
  key: string;
  labelKey: TranslationKey;
  icon: TabIconName;
  href: '/' | '/balance' | '/analytics' | '/subscriptions' | '/profile' | null;
  /**
   * Второстепенные экраны, которые открываются «из» этой вкладки: на них панель
   * подсвечивает её, а не Главную.
   */
  owns?: readonly string[];
};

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
 * Активная вкладка — тёмно-синий круг с белой иконкой и чуть увеличенным
 * размером. Круг не перерисовывается на новом месте, а переезжает: позиция
 * привязана к `Animated.Value`, который пружиной догоняет индекс вкладки.
 */
export function AppTabBar() {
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
  const [rowWidth, setRowWidth] = useState(0);

  useEffect(() => {
    Animated.spring(progress, {
      toValue: activeIndex,
      useNativeDriver: true,
      friction: 9,
      tension: 80,
    }).start();
  }, [activeIndex, progress]);

  const slotWidth = rowWidth > 0 ? rowWidth / TABS.length : 0;
  const translateX = Animated.multiply(progress, slotWidth);

  function openTab(tab: TabDefinition) {
    if (!tab.href) return;
    router.replace(tab.href);
  }

  return (
    <View style={[styles.tray, { paddingBottom: Math.max(insets.bottom, TRAY_PADDING) }]}>
      <View
        style={styles.row}
        onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}>
        {rowWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.circle,
              {
                left: (slotWidth - CIRCLE) / 2,
                transform: [{ translateX }],
              },
            ]}
          />
        ) : null}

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
              <TabIcon
                name={tab.icon}
                size={isActive ? 27 : 24}
                color={isActive ? design.surface : palette.navyMuted}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tray: {
    paddingTop: TRAY_PADDING,
    paddingHorizontal: TRAY_PADDING_H,
    backgroundColor: palette.tray,
    borderTopLeftRadius: radii.tray,
    borderTopRightRadius: radii.tray,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: TOUCH,
  },
  circle: {
    position: 'absolute',
    top: (TOUCH - CIRCLE) / 2,
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    backgroundColor: design.card,
    ...cardShadow,
  },
  slot: {
    flex: 1,
    height: TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
