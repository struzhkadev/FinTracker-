/**
 * Иконки нижней навигации и разделов профиля.
 *
 * Иконки самой навигации пришли из макета в виде SVG (`assets/Icons/*.svg`).
 * React Native не умеет рисовать SVG в `<Image>`, поэтому рядом лежат
 * растрированные копии в PNG — они и грузятся. Растр сделан с запасом ×8 от
 * размера макета (иконка занимает ~27 dp, на плотности 3.5x это ~95 px), так
 * что на любом экране она остаётся резкой. Если исходник обновят — PNG надо
 * пересобрать.
 *
 * `tintColor` перекрашивает PNG по альфе: одна и та же картинка работает и
 * тёмно-синей в активной вкладке, и приглушённой в остальных.
 *
 * Остальные знаки (цель, колокольчик, ползунки, питание) по-прежнему нарисованы
 * вьюхами: они монохромные и цвет приходит пропом.
 */
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import analyticsIcon from '@/assets/Icons/Analytics.png';
import balanceIcon from '@/assets/Icons/Balance.png';
import homeIcon from '@/assets/Icons/Home.png';
import profileIcon from '@/assets/Icons/Profile.png';
import subscriptionsIcon from '@/assets/Icons/Subscriptions.png';

export type TabIconName =
  | 'wallet'
  | 'analytics'
  | 'home'
  | 'subscriptions'
  | 'profile'
  | 'target'
  | 'bell'
  | 'sliders'
  | 'power';

type TabIconProps = {
  name: TabIconName;
  size?: number;
  color: string;
};

/**
 * Иконки из макета вместе с их пропорциями.
 *
 * Ширина и высота — размеры из SVG: у дома и календаря картинка выше, потому
 * что в макете у них есть выступы (крыша, кольца). Масштабируем их одним
 * коэффициентом, иначе набор «поедет» друг относительно друга.
 */
const NAV_ARTWORK: Partial<
  Record<TabIconName, { source: ImageSourcePropType; width: number; height: number }>
> = {
  wallet: { source: balanceIcon, width: 38, height: 29 },
  analytics: { source: analyticsIcon, width: 29, height: 29 },
  home: { source: homeIcon, width: 29, height: 33 },
  subscriptions: { source: subscriptionsIcon, width: 29, height: 32 },
  profile: { source: profileIcon, width: 29, height: 29 },
};

/** Высота «квадратной» иконки набора: от неё считается масштаб остальных. */
const ARTWORK_BASE = 29;

/** Цель: два вложенных кольца и точка в центре. */
function TargetIcon({ size, color }: { size: number; color: string }) {
  const border = Math.max(1.5, size / 10);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: border,
          borderColor: color,
        }}
      />
      <View
        style={{
          width: size * 0.34,
          height: size * 0.34,
          borderRadius: size * 0.17,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

/** Колокольчик: купол и язычок. */
function BellIcon({ size, color }: { size: number; color: string }) {
  const dome = size * 0.74;
  const base = Math.max(1.5, size / 11);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-start' }}>
      <View
        style={{
          width: dome,
          height: dome,
          borderTopLeftRadius: dome / 2,
          borderTopRightRadius: dome / 2,
          borderBottomLeftRadius: dome * 0.18,
          borderBottomRightRadius: dome * 0.18,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          width: dome * 0.92,
          height: base,
          borderRadius: base / 2,
          backgroundColor: color,
          marginTop: -base / 2,
        }}
      />
      <View
        style={{
          width: base * 2,
          height: base * 2,
          borderRadius: base,
          backgroundColor: color,
          marginTop: base * 0.6,
        }}
      />
    </View>
  );
}

/** Настройки: три линии с ползунками. */
function SlidersIcon({ size, color }: { size: number; color: string }) {
  const knobs = [0.68, 0.34, 0.56];
  const line = Math.max(1.6, size / 9);
  const dot = Math.max(5, Math.round(size * 0.34));

  return (
    <View style={{ width: size, gap: Math.max(3, Math.round(size / 4.5)) }}>
      {knobs.map((position) => (
        <View
          key={position}
          style={{
            height: line,
            borderRadius: line / 2,
            backgroundColor: color,
            justifyContent: 'center',
          }}>
          <View
            style={{
              position: 'absolute',
              left: Math.max(0, Math.min(size - dot, size * position - dot / 2)),
              top: -(dot - line) / 2,
              width: dot,
              height: dot,
              borderRadius: dot / 2,
              backgroundColor: color,
            }}
          />
        </View>
      ))}
    </View>
  );
}

/** Выход: кольцо с разрывом и шток — знак питания, он же «завершить сессию». */
function PowerIcon({ size, color }: { size: number; color: string }) {
  const border = Math.max(1.6, size / 9);
  const ring = size * 0.86;
  const stem = Math.max(2, size * 0.14);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          width: ring,
          height: ring,
          borderRadius: ring / 2,
          borderWidth: border,
          borderColor: color,
        }}
      />
      <View
        style={{
          width: stem,
          height: size * 0.5,
          borderRadius: stem / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

export function TabIcon({ name, size = 22, color }: TabIconProps) {
  const artwork = NAV_ARTWORK[name];

  if (artwork) {
    const scale = size / ARTWORK_BASE;

    return (
      <Image
        source={artwork.source}
        resizeMode="contain"
        tintColor={color}
        style={{ width: artwork.width * scale, height: artwork.height * scale }}
      />
    );
  }

  switch (name) {
    case 'target':
      return <TargetIcon size={size} color={color} />;
    case 'bell':
      return <BellIcon size={size} color={color} />;
    case 'power':
      return <PowerIcon size={size} color={color} />;
    case 'sliders':
    default:
      return <SlidersIcon size={size} color={color} />;
  }
}

export const iconStyles = StyleSheet.create({});
