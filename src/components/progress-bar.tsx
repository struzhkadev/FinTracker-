import { Image, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';

// Stretched PNG gradient replaces SVG <LinearGradient>, which caused native SIGSEGV crashes in Hermes.
import gradientFill from '@/assets/ui/progress-gradient.png';
import { design } from '@/theme/design';

type ProgressBarProps = {
  value: number;
  color?: string;
  trackColor?: string;
  gradient?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function ProgressBar({ value, color, trackColor, gradient, style }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const percent = `${clamped * 100}%` as DimensionValue;

  return (
    <View style={[styles.track, trackColor ? { backgroundColor: trackColor } : null, style]}>
      {gradient ? (
        <Image source={gradientFill} style={[styles.fill, { width: percent }]} resizeMode="stretch" />
      ) : (
        <View style={[styles.fill, { width: percent, backgroundColor: color ?? design.card }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: design.tile,
  },
  fill: {
    height: '100%',
  },
});
