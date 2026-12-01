import { StyleSheet, Text, View } from 'react-native';

import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

export type IconProps = {
  size?: number;
  color?: string;
};

export const PlusIcon = ({ size = 26, color = design.accent }: IconProps) => {
  const stroke = Math.max(2, (size * 3.2) / 24);
  const length = (size * 13.5) / 24;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          position: 'absolute',
          width: length,
          height: stroke,
          borderRadius: stroke,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: stroke,
          height: length,
          borderRadius: stroke,
          backgroundColor: color,
        }}
      />
    </View>
  );
};

export const ChevronLeftIcon = ({ size = 30, color = design.ink }: IconProps) => (
  <Text
    style={{
      fontSize: size,
      lineHeight: Math.round(size * 1.05),
      color,
      fontFamily: fonts.regular,
    }}>
    ‹
  </Text>
);

export const ChevronRightIcon = ({ size = 22, color = design.textMuted }: IconProps) => {
  const stroke = Math.max(1.8, (size * 3) / 24);
  const side = (size * 10) / 24;

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <View
        style={{
          width: side,
          height: side,
          borderTopWidth: stroke,
          borderRightWidth: stroke,
          borderRadius: stroke / 3,
          borderColor: color,
          transform: [{ rotate: '45deg' }],
          marginRight: side * 0.18,
          marginTop: side * 0.06,
        }}
      />
    </View>
  );
};

export function StatusDot({ size = 8, color = design.green }: IconProps) {
  return (
    <View
      style={[
        styles.dot,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  dot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
