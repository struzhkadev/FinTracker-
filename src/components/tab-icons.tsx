/**
 * Иконки нижней навигации и разделов профиля.
 *
 * Библиотеки иконок в проекте нет (`@expo/vector-icons` не установлен), поэтому
 * знаки нарисованы вьюхами. Все они монохромные: цвет приходит пропом, чтобы
 * одна и та же иконка работала и серой в неактивной вкладке, и белой внутри
 * синего круга активной.
 */
import { StyleSheet, View } from 'react-native';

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

/** Кошелёк: карта с полосой и точкой-чипом. */
function WalletIcon({ size, color }: { size: number; color: string }) {
  const border = Math.max(1.5, size / 12);

  return (
    <View
      style={{
        width: size,
        height: size * 0.72,
        borderWidth: border,
        borderColor: color,
        borderRadius: size * 0.2,
        justifyContent: 'center',
      }}>
      <View style={{ height: border, backgroundColor: color, marginTop: -size * 0.14 }} />
      <View
        style={{
          position: 'absolute',
          right: size * 0.12,
          width: size * 0.2,
          height: size * 0.2,
          borderRadius: size * 0.1,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

/** Аналитика: три столбика разной высоты. */
function AnalyticsIcon({ size, color }: { size: number; color: string }) {
  const barWidth = Math.max(2.5, size / 7);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: barWidth * 0.8, height: size }}>
      {[0.55, 1, 0.75].map((ratio) => (
        <View
          key={ratio}
          style={{
            width: barWidth,
            height: size * ratio,
            borderRadius: barWidth / 2,
            backgroundColor: color,
          }}
        />
      ))}
    </View>
  );
}

/** Дом: крыша-ромб и корпус. Одного цвета, поэтому стык не виден. */
function HomeIcon({ size, color }: { size: number; color: string }) {
  const roof = size * 0.62;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View
        style={{
          position: 'absolute',
          top: size * 0.06,
          width: roof,
          height: roof,
          borderRadius: size * 0.1,
          backgroundColor: color,
          transform: [{ rotate: '45deg' }],
        }}
      />
      <View
        style={{
          width: size * 0.76,
          height: size * 0.52,
          borderBottomLeftRadius: size * 0.12,
          borderBottomRightRadius: size * 0.12,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

/** Подписки: календарь с шапкой и двумя делениями. */
function SubscriptionsIcon({ size, color }: { size: number; color: string }) {
  const border = Math.max(1.5, size / 12);
  const head = Math.round(size * 0.26);
  const dot = Math.max(1.6, Math.round(size * 0.12));

  return (
    <View
      style={{
        width: size,
        height: size,
        borderWidth: border,
        borderColor: color,
        borderRadius: Math.round(size * 0.24),
        overflow: 'hidden',
      }}>
      <View style={{ height: head, backgroundColor: color }} />
      <View style={{ flexDirection: 'row', gap: dot, paddingTop: dot, paddingLeft: dot }}>
        <View style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: color }} />
        <View style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: color }} />
      </View>
    </View>
  );
}

/** Профиль: голова и плечи. */
function ProfileIcon({ size, color }: { size: number; color: string }) {
  const head = size * 0.4;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View
        style={{
          position: 'absolute',
          top: 0,
          width: head,
          height: head,
          borderRadius: head / 2,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          width: size * 0.82,
          height: size * 0.42,
          borderTopLeftRadius: size * 0.41,
          borderTopRightRadius: size * 0.41,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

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
          style={{ height: line, borderRadius: line / 2, backgroundColor: color, justifyContent: 'center' }}>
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
  switch (name) {
    case 'wallet':
      return <WalletIcon size={size} color={color} />;
    case 'analytics':
      return <AnalyticsIcon size={size} color={color} />;
    case 'home':
      return <HomeIcon size={size} color={color} />;
    case 'subscriptions':
      return <SubscriptionsIcon size={size} color={color} />;
    case 'profile':
      return <ProfileIcon size={size} color={color} />;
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
