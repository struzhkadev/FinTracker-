/**
 * Графики и плитки аналитики.
 *
 * Всё рисуется библиотекой `react-native-gifted-charts` поверх
 * `react-native-svg` — не вручную. Внешний вид карточек общий: те же белые
 * поверхности, что на «Балансе».
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Language } from '@/i18n/types';
import { formatAmount, formatMoney } from '@/lib/format';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

import { RoundedDonut } from './rounded-donut';

/** Палитра категорий: тёмно-синий первым, дальше контрастные цвета. */
export const CHART_COLORS = ['#2E4C8C', '#EA4E40', '#34B86B', '#F5A623', '#8E64D8', '#3AA6C9'];

type ChartCardProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
};

export function ChartCard({ title, subtitle, action, children }: ChartCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{title}</Text>
        {action}
      </View>
      {subtitle ? <Text style={styles.cardSubtitle}>{subtitle}</Text> : null}
      {children}
    </View>
  );
}

export type DonutSlice = {
  key: string;
  label: string;
  value: number;
  color: string;
};

/**
 * Кольцевая диаграмма по категориям.
 *
 * Кольцо тонкое, с лёгкой обводкой — как в макете. Нажатие на сектор (и на
 * строку легенды) выбирает категорию: на этом строится показ лимита.
 */
export function CategoryDonut({
  slices,
  centerTitle,
  centerValue,
  selectedKey,
  onSelect,
  legendHint,
}: {
  slices: DonutSlice[];
  centerTitle: string;
  centerValue: string;
  selectedKey?: string | null;
  onSelect?: (key: string) => void;
  legendHint?: string;
}) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);

  return (
    <View style={styles.donutWrap}>
      <RoundedDonut
        slices={slices.map((slice) => ({
          key: slice.key,
          value: slice.value,
          color: slice.color,
        }))}
        size={214}
        // Плоское кольцо: тоньше в полтора раза, без зазоров и без скруглений.
        thickness={17}
        gapDegrees={0}>
        <View style={styles.donutCenter}>
          <Text style={styles.donutCenterTitle} numberOfLines={1}>
            {centerTitle}
          </Text>
          <Text style={styles.donutCenterValue} numberOfLines={1} adjustsFontSizeToFit>
            {centerValue}
          </Text>
        </View>
      </RoundedDonut>

      <View style={styles.donutLegend}>
        {slices.map((slice) => {
          const share = total > 0 ? Math.round((slice.value / total) * 100) : 0;
          const active = selectedKey === slice.key;
          const Row = onSelect ? Pressable : View;

          return (
            <Row
              key={slice.key}
              {...(onSelect ? { onPress: () => onSelect(slice.key), accessibilityRole: 'button' } : {})}
              style={[styles.legendRowItem, active && styles.legendRowItemActive]}>
              <View style={[styles.dot, { backgroundColor: slice.color }]} />
              <Text style={styles.legendName} numberOfLines={1}>
                {slice.label}
              </Text>
              <Text style={styles.legendPercent}>{share}%</Text>
            </Row>
          );
        })}

        {legendHint ? <Text style={styles.legendHint}>{legendHint}</Text> : null}
      </View>
    </View>
  );
}

/** Кольцо «потрачено из лимита» — открывается по нажатию на категорию расходов. */
export function LimitRing({
  spent,
  limit,
  label,
  color: sliceColor,
  currency,
  language,
}: {
  spent: number;
  limit: number;
  label: string;
  /** Цвет категории из кольца «Расходы по категориям». */
  color: string;
  currency: string;
  language: Language;
}) {
  const rest = Math.max(0, limit - spent);
  const over = spent > limit;
  const percent = limit > 0 ? Math.round((spent / limit) * 100) : 0;
  // Цвет тот же, что у категории в кольце; перерасход всё равно красный.
  const color = over ? design.red : sliceColor;

  return (
    <View style={styles.limitWrap}>
      <RoundedDonut
        slices={[
          { key: 'spent', value: spent, color },
          { key: 'rest', value: rest, color: design.tile },
        ]}
        size={170}
        thickness={14}
        gapDegrees={0}>
        <View style={styles.donutCenter}>
          <Text style={styles.limitPercent}>{percent}%</Text>
        </View>
      </RoundedDonut>

      <View style={styles.limitTexts}>
        <Text style={styles.limitLabel} numberOfLines={2}>
          {label}
        </Text>
        <Text style={[styles.limitValue, over && { color: design.red }]}>
          {formatMoney(spent, currency, language)}
        </Text>
        <Text style={styles.limitHint}>
          {formatAmount(limit, language)} {currency}
        </Text>
      </View>
    </View>
  );
}

/**
 * Средний чек: сетка «чеков» 3×3.
 *
 * Вместо графика — карточки: иконка категории, сумма и число трат. Так видно и
 * размер чека, и как часто тратили, без осей и легенд.
 */
export function CheckGrid({
  items,
  countLabel,
  emptyLabel,
  showAllLabel,
  collapseLabel,
  language,
}: {
  items: { key: string; icon: string; label: string; average: number; count: number }[];
  countLabel: (count: number) => string;
  emptyLabel: string;
  showAllLabel: (count: number) => string;
  collapseLabel: string;
  /** Язык формата суммы: в английском интерфейсе разделители другие. */
  language: Language;
}) {
  const [expanded, setExpanded] = useState(false);
  if (items.length === 0) return <Text style={styles.emptyText}>{emptyLabel}</Text>;

  // Девять плиток — это ровно сетка 3×3. Всё, что дальше, прячем под кнопку,
  // чтобы блок не растягивал страницу на несколько экранов.
  const LIMIT = 9;
  const hasMore = items.length > LIMIT;
  const visible = expanded || !hasMore ? items : items.slice(0, LIMIT);

  return (
    <View style={styles.checkBlock}>
      <View style={styles.checkGrid}>
        {visible.map((item) => (
          <View key={item.key} style={styles.checkCard}>
            <Text style={styles.checkIcon}>{item.icon}</Text>
            <Text style={styles.checkValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatAmount(item.average, language)}
            </Text>
            <Text style={styles.checkCount} numberOfLines={1}>
              {countLabel(item.count)}
            </Text>
            <Text style={styles.checkName} numberOfLines={1}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>

      {hasMore ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setExpanded((current) => !current)}
          style={({ pressed }) => [styles.checkToggle, pressed && styles.checkTogglePressed]}>
          <Text style={styles.checkToggleText}>
            {expanded ? collapseLabel : showAllLabel(items.length)}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: design.surface,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 8,
    ...cardShadow,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  cardSubtitle: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  emptyText: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  chartWrap: {
    gap: 6,
  },
  chartFrame: {
    backgroundColor: '#EAF1FC',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#DCE7FA',
    paddingVertical: 10,
    paddingRight: 8,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 18,
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendText: {
    color: design.ink,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  monthLabel: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 10,
  },
  donutWrap: {
    alignItems: 'center',
    gap: 10,
  },
  donutChart: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 116,
  },
  donutCenterTitle: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 10,
    textAlign: 'center',
  },
  donutCenterValue: {
    color: design.card,
    fontFamily: fonts.bold,
    fontSize: 16,
    textAlign: 'center',
  },
  donutLegend: {
    alignSelf: 'stretch',
    gap: 6,
  },
  legendRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  legendRowItemActive: {
    backgroundColor: design.tile,
  },
  legendName: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  legendPercent: {
    color: design.muted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  legendHint: {
    marginTop: 2,
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 11,
  },
  limitWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingTop: 4,
  },
  limitPercent: {
    color: design.card,
    fontFamily: fonts.bold,
    fontSize: 17,
  },
  limitTexts: {
    flex: 1,
    gap: 3,
  },
  limitLabel: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  limitValue: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  limitHint: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  checkGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  checkBlock: {
    gap: 10,
  },
  checkToggle: {
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: design.tile,
  },
  checkTogglePressed: {
    opacity: 0.8,
  },
  checkToggleText: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  checkCard: {
    width: '31.5%',
    backgroundColor: design.tile,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
    gap: 2,
  },
  checkIcon: {
    fontSize: 26,
  },
  checkValue: {
    color: design.card,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  checkCount: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 10,
  },
  checkName: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 10,
  },
});
