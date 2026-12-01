import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

export type DonutSliceValue = {
  key: string;
  value: number;
  color: string;
};

type RoundedDonutProps = {
  slices: DonutSliceValue[];
  size?: number;
  thickness?: number;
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
  if (total <= 0) {
    return (
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} />
        {children ? <View style={styles.center}>{children}</View> : null}
      </View>
    );
  }
  const radius = (size - thickness) / 2;
  const center = size / 2;

  const capDegrees = 0;

  const pointAt = (degrees: number) => {
    const radians = (degrees * Math.PI) / 180;
    return {
      x: center + radius * Math.cos(radians),
      y: center + radius * Math.sin(radians),
    };
  };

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

      const inset = Math.min(capDegrees, Math.max(0, (span - gapDegrees) / 2 - 0.75));
      const from = offset + gapDegrees / 2 + inset;
      const to = offset + span - gapDegrees / 2 - inset;

      if (to <= from) return null;

      // Render a full circle (>= 359.5 deg) as <Circle>; an SVG arc Path with coincident endpoints draws nothing.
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
