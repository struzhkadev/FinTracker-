/**
 * «Последние цели» с макета Главной: строки с кольцом прогресса.
 *
 * Кольцо рисуется через `react-native-svg`: дуга с круглым торцом, поэтому даже
 * маленький процент виден как аккуратный штрих, а не как точка. Цвет дуги:
 * зелёный у закрытой цели, тёмно-синий у остальных — как в макете.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

export type RecentGoal = {
  id: string;
  title: string;
  /** Доля накопленного: 0..1. */
  progress: number;
};

type RecentGoalsProps = {
  items: RecentGoal[];
  onPress: (goalId: string) => void;
};

/** Кольцо прогресса: подложка + дуга от 12 часов по часовой стрелке. */
function GoalRing({ value, size = 34, thickness = 4 }: { value: number; size?: number; thickness?: number }) {
  const clamped = Math.min(Math.max(value, 0), 1);
  const radius = (size - thickness) / 2;
  const center = size / 2;
  const length = 2 * Math.PI * radius;
  const color = clamped >= 1 ? design.green : design.card;

  return (
    <Svg width={size} height={size}>
      <Circle
        cx={center}
        cy={center}
        r={radius}
        stroke="#DCE9FB"
        strokeWidth={thickness}
        fill="none"
      />
      {clamped > 0 ? (
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={color}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={`${length * clamped} ${length}`}
          fill="none"
          transform={`rotate(-90 ${center} ${center})`}
        />
      ) : null}
    </Svg>
  );
}

export function RecentGoals({ items, onPress }: RecentGoalsProps) {
  return (
    <View style={styles.list}>
      {items.map((item) => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          accessibilityLabel={`${item.title}, ${Math.round(item.progress * 100)}%`}
          onPress={() => onPress(item.id)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <GoalRing value={item.progress} />

          <Text style={styles.name} numberOfLines={1}>
            {item.title}
          </Text>

          <Text style={styles.percent}>{Math.round(item.progress * 100)}%</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    height: 50,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: design.surface,
    shadowColor: design.card,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  pressed: {
    opacity: 0.7,
  },
  name: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  percent: {
    color: design.muted,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
});
