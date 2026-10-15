/**
 * Иконки экрана «Подписки»: часть нарисована вьюхами, часть — глифы системного
 * шрифта. Библиотеки иконок в проекте нет (`@expo/vector-icons` не установлен),
 * а добавлять зависимость ради десятка знаков не хочется: лишний пакет пришлось
 * бы ставить всей команде. Все иконки собраны в одном файле — если решите
 * подключить `@expo/vector-icons`, меняется только он, экраны не трогаются.
 */
import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';

import { palette } from '../palette';

export type IconProps = {
  size?: number;
  color?: string;
};

/** Календарь: рамка с залитой «шапкой» и двумя делениями под ней. */
export function CalendarIcon({ size = 16, color = palette.textMuted }: IconProps) {
  const border = Math.max(1.4, size / 12);
  const head = Math.round(size * 0.27);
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

/** Календарь без заливки — для строк «следующее списание» и расписания. */
export function CalendarOutlineIcon({ size = 16, color = palette.accent }: IconProps) {
  const border = Math.max(1.4, size / 12);

  return (
    <View
      style={{
        width: size,
        height: size,
        borderWidth: border,
        borderColor: color,
        borderRadius: Math.round(size * 0.24),
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: Math.round(size * 0.16),
      }}>
      <View style={{ width: size * 0.5, height: border, backgroundColor: color }} />
    </View>
  );
}

/** Лампочка для блока совета: колба и цоколь. */
export function BulbIcon({ size = 22, color = palette.accent }: IconProps) {
  const bulb = Math.round(size * 0.64);
  const base = Math.max(1.5, size / 12);

  return (
    <View style={{ width: size, height: size, alignItems: 'center' }}>
      <View
        style={{
          width: bulb,
          height: bulb,
          borderRadius: bulb / 2,
          borderWidth: Math.max(1.5, size / 12),
          borderColor: color,
        }}
      />
      <View
        style={{
          width: Math.round(bulb * 0.46),
          height: base,
          borderRadius: base / 2,
          backgroundColor: color,
          marginTop: Math.max(2, Math.round(size * 0.09)),
        }}
      />
    </View>
  );
}

/** Сортировка: три линии с ползунками, как в референсе. */
export function SlidersIcon({ size = 16, color = palette.accent }: IconProps) {
  const knobs = [0.68, 0.34, 0.56];
  const line = Math.max(1.6, size / 9);
  const dot = Math.max(5, Math.round(size * 0.36));

  return (
    <View style={{ width: size, gap: Math.max(3, Math.round(size / 4.5)) }}>
      {knobs.map((position, index) => (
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

/** Глиф системного шрифта: «+», «‹», «›», «×», «⌄» есть в любой гарнитуре. */
function Glyph({
  children,
  size = 24,
  color = palette.text,
  weight = '400',
}: IconProps & { children: string; weight?: TextStyle['fontWeight'] }) {
  return (
    <Text style={{ fontSize: size, lineHeight: Math.round(size * 1.05), color, fontWeight: weight }}>
      {children}
    </Text>
  );
}

export const PlusIcon = ({ size = 28, color = palette.accent }: IconProps) => (
  <Glyph size={size} color={color}>
    +
  </Glyph>
);

export const ChevronLeftIcon = ({ size = 30, color = palette.text }: IconProps) => (
  <Glyph size={size} color={color}>
    ‹
  </Glyph>
);

export const ChevronRightIcon = ({ size = 22, color = palette.textMuted }: IconProps) => (
  <Glyph size={size} color={color}>
    ›
  </Glyph>
);

export const ChevronDownIcon = ({ size = 16, color = palette.accent }: IconProps) => (
  <Glyph size={size} color={color}>
    ⌄
  </Glyph>
);

export const CloseIcon = ({ size = 26, color = palette.textMuted }: IconProps) => (
  <Glyph size={size} color={color}>
    ×
  </Glyph>
);

export const CheckIcon = ({ size = 15, color = palette.accent }: IconProps) => (
  <Glyph size={size} color={color} weight="600">
    ✓
  </Glyph>
);

type ProgressRingProps = {
  /** Доля заполнения от 0 до 1. */
  value: number;
  size?: number;
  thickness?: number;
  color: string;
  trackColor: string;
  /** Содержимое в центре кольца — обычно процент. */
  children?: ReactNode;
};

/**
 * Кольцо прогресса без внешних зависимостей: кольцо-подложка и точки,
 * расставленные по окружности. Точки чуть перекрывают друг друга, поэтому
 * читаются как сплошная дуга — этого достаточно для макета.
 */
const RING_SEGMENTS = 44;

export function ProgressRing({
  value,
  size = 104,
  thickness = 9,
  color,
  trackColor,
  children,
}: ProgressRingProps) {
  const clamped = Math.min(Math.max(value, 0), 1);
  const filled = Math.round(clamped * RING_SEGMENTS);
  const radius = size / 2;
  // Диаметр точки = длина дуги одного сегмента, иначе кольцо будет «бусами».
  const dot = Math.max(3, Math.ceil((Math.PI * (size - thickness)) / RING_SEGMENTS) + 1);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: radius,
          borderWidth: thickness,
          borderColor: trackColor,
        }}
      />

      {Array.from({ length: filled }, (_, index) => (
        <View
          key={index}
          style={{
            position: 'absolute',
            width: size,
            height: size,
            alignItems: 'center',
            transform: [{ rotate: `${(index * 360) / RING_SEGMENTS}deg` }],
          }}>
          <View
            style={{
              width: dot,
              height: dot,
              borderRadius: dot / 2,
              backgroundColor: color,
              marginTop: -dot / 2,
            }}
          />
        </View>
      ))}

      {children}
    </View>
  );
}

/** Точка-статус для бейджа «Активна». */
export function StatusDot({ size = 8, color = palette.success }: IconProps) {
  return <View style={[styles.dot, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]} />;
}

const styles = StyleSheet.create({
  dot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
