import { Image, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';

import gradientFill from '../../assets/ui/progress-gradient.png';
import { design } from '@/theme/design';

type ProgressBarProps = {
  /** Доля заполнения от 0 до 1. */
  value: number;
  /** Цвет заливки, если градиент не нужен. */
  color?: string;
  /** Цвет дорожки: на градиенте страницы светлая подложка читается лучше. */
  trackColor?: string;
  /** Градиент заливки (картинка с прозрачным фоном не нужна — растягиваем). */
  gradient?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Полоса прогресса в стиле макета.
 *
 * Заливка — картинка-градиент, растянутая по ширине процента: SVG-градиент
 * в этом месте ронял нативный рендер (SIGSEGV в Hermes), а обычный View
 * градиент не умеет. Картинка весит 200 байт и растягивается без потерь.
 */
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
