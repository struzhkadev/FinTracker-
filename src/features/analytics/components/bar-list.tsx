import { StyleSheet, Text, View } from 'react-native';

import { palette } from '@/theme/palette';

export type BarItem = {
  key: string;
  label: string;
  icon?: string;
  /** Готовая подпись суммы: форматирование живёт на странице. */
  value: string;
  /**
   * Доля от общей суммы, 0..1. Если `null` — полоска не рисуется: у категории
   * нет лимита, и показывать «использование бюджета» нечего.
   */
  share: number | null;
  color?: string;
};

/**
 * Горизонтальные бары — основной график разбивки по категориям.
 *
 * Полоска рисуется обычным `View`, без библиотек графиков: для доли от целого
 * этого достаточно, а лишняя нативная зависимость потребовала бы пересборки.
 */
export function BarList({ items }: { items: BarItem[] }) {
  return (
    <View style={styles.list}>
      {items.map((item) => (
        <View key={item.key} style={styles.row}>
          <View style={styles.top}>
            <Text style={styles.label} numberOfLines={1}>
              {item.icon ? `${item.icon} ` : ''}
              {item.label}
            </Text>
            <Text style={styles.value}>{item.value}</Text>
          </View>

          {item.share === null ? null : (
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  {
                    // Минимальная видимая ширина: доля в 0,4% иначе превратилась бы в пустоту.
                    width: `${item.share > 0 ? Math.max(3, Math.round(item.share * 100)) : 0}%`,
                    backgroundColor: item.color ?? palette.accent,
                  },
                ]}
              />
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

/** Цвета для баров: соседние категории не должны сливаться. */
export const BAR_COLORS = [
  palette.accent,
  palette.success,
  palette.warning,
  palette.violet,
  palette.danger,
  '#0EA5E9',
  '#EC4899',
  '#14B8A6',
] as const;

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  row: {
    gap: 6,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  label: {
    flexShrink: 1,
    color: palette.text,
    fontSize: 14,
  },
  value: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '600',
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: palette.neutralSoft,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
});
