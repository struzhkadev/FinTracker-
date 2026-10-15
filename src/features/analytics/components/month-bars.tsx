import { StyleSheet, Text, View } from 'react-native';

import { palette } from '@/theme/palette';

const CHART_HEIGHT = 120;

type MonthBarsProps = {
  points: { label: string; amount: number; isSelected: boolean }[];
  /** Подпись под графиком: максимум за период. */
  caption?: string;
};

/**
 * Столбики по месяцам — динамика расходов.
 *
 * Столбцы, а не линия: без библиотеки графиков линия потребовала бы нативного
 * модуля и пересборки приложения, а тренд читается и по столбцам.
 */
export function MonthBars({ points, caption }: MonthBarsProps) {
  const max = points.reduce((value, point) => Math.max(value, point.amount), 0);

  return (
    <View style={styles.wrapper}>
      <View style={styles.chart}>
        {points.map((point, index) => {
          const ratio = max > 0 ? point.amount / max : 0;
          // У нуля столбика нет вовсе, у ненулевого — минимум 4 точки,
          // иначе маленькая трата выглядела бы как отсутствие данных.
          const height = point.amount > 0 ? Math.max(4, ratio * CHART_HEIGHT) : 0;

          return (
            <View key={index} style={styles.column}>
              <View
                style={[
                  styles.bar,
                  {
                    height,
                    backgroundColor: point.isSelected ? palette.accent : palette.accentSoft,
                  },
                ]}
              />
            </View>
          );
        })}
      </View>

      <View style={styles.labels}>
        {points.map((point, index) => (
          <Text
            key={index}
            style={[styles.label, point.isSelected && styles.labelSelected]}
            numberOfLines={1}>
            {point.label}
          </Text>
        ))}
      </View>

      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
  },
  chart: {
    height: CHART_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  column: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  bar: {
    width: '100%',
    borderRadius: 6,
  },
  labels: {
    flexDirection: 'row',
    gap: 6,
  },
  label: {
    flex: 1,
    textAlign: 'center',
    color: palette.textMuted,
    fontSize: 10,
  },
  labelSelected: {
    color: palette.accent,
    fontWeight: '600',
  },
  caption: {
    color: palette.textMuted,
    fontSize: 12,
  },
});
