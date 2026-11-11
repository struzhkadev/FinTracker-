/**
 * Вертикальный градиент на `react-native-svg`.
 *
 * Сделан на SVG, а не на нативном `react-native-linear-gradient`: SVG уже
 * подключён в сборке, и такой градиент не требует пересборки клиента.
 * Цвета задаются сверху вниз; прозрачность — через `stopOpacity`.
 */
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

type FadeStop = {
  /** Цвет в формате #RRGGBB. */
  color: string;
  /** Прозрачность 0..1. */
  opacity: number;
  /** Позиция 0..1 по высоте. */
  offset: number;
};

type VerticalFadeProps = {
  stops: readonly FadeStop[];
  style?: StyleProp<ViewStyle>;
};

/** Уникальный id градиента: на экране их может быть несколько. */
function useGradientId() {
  const [id] = useState(() => `vf-${Math.random().toString(36).slice(2, 9)}`);
  return id;
}

export function VerticalFade({ stops, style }: VerticalFadeProps) {
  const [height, setHeight] = useState(0);
  const id = useGradientId();

  return (
    <View
      pointerEvents="none"
      style={[styles.wrap, style]}
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
      {height > 0 ? (
        <Svg width="100%" height={height}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              {stops.map((stop) => (
                <Stop
                  key={stop.offset}
                  offset={stop.offset}
                  stopColor={stop.color}
                  stopOpacity={stop.opacity}
                />
              ))}
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height={height} fill={`url(#${id})`} />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
  },
});
