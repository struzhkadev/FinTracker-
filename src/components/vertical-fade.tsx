import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

type FadeStop = {
  color: string;
  opacity: number;
  offset: number;
};

type VerticalFadeProps = {
  stops: readonly FadeStop[];
  style?: StyleProp<ViewStyle>;
};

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
