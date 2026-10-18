import { usePathname, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabIcon, type TabIconName } from '@/components/tab-icons';
import { useTranslation, type TranslationKey } from '@/i18n';
import { palette, softShadow } from '@/theme/palette';

/** Высота плашки навигации. Она стоит в потоке, поэтому экраны под неё ничего не прячут. */
const BAR_HEIGHT = 70;
const BAR_MARGIN = 16;
const CIRCLE = 76;
const SLOTS_PADDING = 6;

type TabDefinition = {
  key: string;
  /** Ключ перевода: панель перерисовывается при смене языка. */
  labelKey: TranslationKey;
  icon: TabIconName;
  /** Маршрут вкладки. null — вкладка ещё не готова и не нажимается. */
  href: '/' | '/balance' | '/analytics' | '/subscriptions' | '/profile' | null;
  /**
   * Второстепенные экраны, которые открываются «из» этой вкладки: на них панель
   * подсвечивает её, а не Главную. Без этого круг уезжал на середину.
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
    owns: ['/categories'],
  },
];

const DEFAULT_ACTIVE = 2;

/**
 * Нижняя навигация.
 *
 * Активная вкладка — единственное выделение на панели: синий круг с белой
 * иконкой и подписью. Круг один на всю панель и переезжает пружиной к нужной
 * вкладке, поэтому переключение выглядит как движение, а не как смена цвета
 * у двух элементов.
 *
 * Круг нарисован поверх слотов и сам несёт иконку с подписью активной вкладки.
 * Слот активной вкладки в это время прозрачный — так содержимое не двоится и
 * не «мигает» в момент смены вкладки.
 */
export function AppTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const [barWidth, setBarWidth] = useState(0);
  const [translateX] = useState(() => new Animated.Value(0));

  // Активная вкладка — та, чей маршрут открыт. Второстепенные экраны (цели,
  // формы, категории) принадлежат своей вкладке и подсвечивают её.
  const foundIndex = TABS.findIndex(
    (tab) =>
      tab.href === pathname ||
      (tab.owns?.some((route) => pathname === route || pathname.startsWith(`${route}/`)) ?? false),
  );
  const activeIndex = foundIndex === -1 ? DEFAULT_ACTIVE : foundIndex;
  const activeTab = TABS[activeIndex];
  const slotWidth = barWidth > 0 ? (barWidth - SLOTS_PADDING * 2) / TABS.length : 0;
  const targetX = SLOTS_PADDING + activeIndex * slotWidth + (slotWidth - CIRCLE) / 2;

  useEffect(() => {
    if (!barWidth) return;
    Animated.spring(translateX, {
      toValue: targetX,
      useNativeDriver: true,
      speed: 14,
      bounciness: 6,
    }).start();
  }, [barWidth, targetX, translateX]);

  function handleLayout(event: LayoutChangeEvent) {
    const width = event.nativeEvent.layout.width;
    const isFirstMeasure = barWidth === 0;
    setBarWidth(width);

    // На первом измерении ставим круг сразу на место: иначе он «приедет»
    // из левого края при открытии экрана.
    if (isFirstMeasure) {
      const slot = (width - SLOTS_PADDING * 2) / TABS.length;
      translateX.setValue(SLOTS_PADDING + activeIndex * slot + (slot - CIRCLE) / 2);
    }
  }

  function openTab(tab: TabDefinition) {
    if (!tab.href) return;
    router.replace(tab.href);
  }

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.bar} onLayout={handleLayout}>
        <View style={styles.slots}>
          {TABS.map((tab, index) => {
            const isActive = index === activeIndex;
            const isDisabled = tab.href === null;

            return (
              <Pressable
                key={tab.key}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive, disabled: isDisabled }}
                disabled={isDisabled}
                onPress={() => openTab(tab)}
                style={styles.slot}>
                {/* Содержимое активной вкладки рисует круг, поэтому здесь оно скрыто. */}
                <View style={[styles.slotContent, isActive && styles.hidden]}>
                  <TabIcon name={tab.icon} size={21} color={isDisabled ? palette.border : palette.textMuted} />
                  <Text style={[styles.label, isDisabled && styles.labelDisabled]}>
                    {t(tab.labelKey)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {barWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.circle, { transform: [{ translateX }] }]}>
            <TabIcon name={activeTab.icon} size={22} color="#FFFFFF" />
            <Text style={styles.circleLabel}>{t(activeTab.labelKey)}</Text>
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: BAR_MARGIN,
    paddingTop: 6,
  },
  bar: {
    height: BAR_HEIGHT,
    borderRadius: 24,
    backgroundColor: palette.card,
    ...softShadow,
  },
  slots: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SLOTS_PADDING,
  },
  slot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotContent: {
    alignItems: 'center',
    gap: 3,
    opacity: 1,
  },
  hidden: {
    opacity: 0,
  },
  label: {
    color: palette.textMuted,
    fontSize: 10,
    fontWeight: '500',
  },
  labelDisabled: {
    color: palette.border,
  },
  circle: {
    position: 'absolute',
    top: (BAR_HEIGHT - CIRCLE) / 2,
    left: 0,
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    backgroundColor: palette.accent,
    shadowColor: palette.accent,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  circleLabel: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
});
