/**
 * Кольцевая диаграмма как в макете.
 *
 * Каждый сектор — дуга с круглыми торцами. Зазор задаётся в градусах и
 * отсчитывается между **краями скруглений**, а не между концами штриха:
 * скругление вытягивает дугу на пол толщины с каждой стороны, из-за чего при
 * наивном `strokeDasharray` промежуток схлопывается и кольцо выглядит сплошным.
 *
 * Поэтому дуга строится путём: её начало и конец сдвинуты внутрь на радиус
 * скругления, а `strokeLinecap="round"` рисует ровно эти половинки круга.
 */
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

export type DonutSliceValue = {
  key: string;
  value: number;
  color: string;
};

type RoundedDonutProps = {
  slices: DonutSliceValue[];
  /** Диаметр кольца в точках. */
  size?: number;
  /** Толщина кольца. */
  thickness?: number;
  /** Видимый зазор между секторами в градусах. */
  gapDegrees?: number;
  children?: React.ReactNode;
};

export function RoundedDonut({
  slices,
  size = 190,
  thickness = 17,
  gapDegrees = 0,
  children,
}: RoundedDonutProps) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const radius = (size - thickness) / 2;
  const center = size / 2;

  // Торцы прямые: кольцо плоское, без скруглений на стыках.
  const capDegrees = 0;

  const pointAt = (degrees: number) => {
    const radians = (degrees * Math.PI) / 180;
    return {
      x: center + radius * Math.cos(radians),
      y: center + radius * Math.sin(radians),
    };
  };

  // Углы считаем заранее и без изменения внешних переменных: каждый сектор
  // знает свой абсолютный угол старта от 12 часов.
  const spans = slices.map((slice) => (slice.value / total) * 360);
  const starts = spans.reduce<number[]>((acc, _span, index) => {
    acc.push(index === 0 ? -90 : (acc[index - 1] ?? -90) + (spans[index - 1] ?? 0));
    return acc;
  }, []);

  const arcs = slices
    .filter((slice) => slice.value > 0)
    .map((slice) => {
      const index = slices.indexOf(slice);
      const span = spans[index] ?? 0;
      const offset = starts[index] ?? -90;

      // Маленький сектор короче двух скруглений: укорачиваем его меньше, иначе
      // дуга схлопнется в ноль и цвет с легенды исчезнет с кольца.
      const inset = Math.min(capDegrees, Math.max(0, (span - gapDegrees) / 2 - 0.75));
      const from = offset + gapDegrees / 2 + inset;
      const to = offset + span - gapDegrees / 2 - inset;

      if (to <= from) return null;

      // Полный круг (одна категория на 100%) дугой не нарисовать: её начало и
      // конец совпадают, и SVG рисует пустоту. Такой случай — отдельная
      // окружность.
      if (to - from >= 359.5) {
        return (
          <Circle
            key={slice.key}
            cx={center}
            cy={center}
            r={radius}
            stroke={slice.color}
            strokeWidth={thickness}
            fill="none"
          />
        );
      }

      const startPoint = pointAt(from);
      const endPoint = pointAt(to);
      const largeArc = to - from > 180 ? 1 : 0;

      return (
        <Path
          key={slice.key}
          d={`M ${startPoint.x} ${startPoint.y} A ${radius} ${radius} 0 ${largeArc} 1 ${endPoint.x} ${endPoint.y}`}
          stroke={slice.color}
          strokeWidth={thickness}
          strokeLinecap="butt"
          fill="none"
        />
      );
    });

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>{arcs}</Svg>
      {children ? <View style={styles.center}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
