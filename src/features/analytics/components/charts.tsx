/**
 * Графики аналитики.
 *
 * Рисуются библиотекой `react-native-gifted-charts` (поверх `react-native-svg`),
 * а не вручную: столбики, кольцевые диаграммы и динамика должны выглядеть как на
 * макете и корректно вести себя при любых суммах.
 *
 * Обёртка `ChartCard` задаёт общий вид карточек — тот же, что на «Балансе».
 */
import { BarChart, PieChart } from 'react-native-gifted-charts';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Language } from '@/i18n/types';
import { formatAmount, formatMoney } from '@/lib/format';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

import type { MonthPoint } from '../logic';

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

/** Доходы и расходы: два столбика на общей шкале плюс итог месяца. */
export function IncomeExpenseBars({
  income,
  expenses,
  left,
  currency,
  language,
}: {
  income: number;
  expenses: number;
  left: number;
  currency: string;
  language: Language;
}) {
  const max = Math.max(income, expenses, 1);

  return (
    <View style={styles.barsWrap}>
      <BarChart
        data={[
          { value: income, frontColor: design.green, label: '•' },
          { value: expenses, frontColor: design.red, label: '•' },
        ]}
        barWidth={54}
        spacing={44}
        initialSpacing={28}
        maxValue={max}
        noOfSections={3}
        hideRules
        yAxisThickness={0}
        xAxisThickness={0}
        hideYAxisText
        height={140}
        barBorderTopLeftRadius={8}
        barBorderTopRightRadius={8}
        isAnimated
        xAxisLabelTextStyle={styles.hiddenLabel}
      />

      <View style={styles.legendRow}>
        <LegendItem color={design.green} label={formatMoney(income, currency, language)} />
        <LegendItem color={design.red} label={formatMoney(expenses, currency, language)} />
      </View>

      <Text style={[styles.leftText, left < 0 && { color: design.red }]}>
        {formatMoney(left, currency, language)}
      </Text>
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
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
 * Нажатие на сектор (и на строку легенды) выбирает категорию — на этом строится
 * показ лимита: у расходов по категориям он открывает отдельное кольцо.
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
      <View style={styles.donutChart}>
        <PieChart
          data={slices.map((slice) => ({
            value: slice.value,
            color: slice.color,
            // Библиотека принимает нажатия по сектору — без этого лимит не открыть.
            onPress: onSelect ? () => onSelect(slice.key) : undefined,
          }))}
          donut
          radius={96}
          innerRadius={62}
          innerCircleColor={design.surface}
          centerLabelComponent={() => (
            <View style={styles.donutCenter}>
              <Text style={styles.donutCenterTitle} numberOfLines={1}>
                {centerTitle}
              </Text>
              <Text style={styles.donutCenterValue} numberOfLines={1} adjustsFontSizeToFit>
                {centerValue}
              </Text>
            </View>
          )}
        />
      </View>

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
  currency,
  language,
}: {
  spent: number;
  limit: number;
  label: string;
  currency: string;
  language: Language;
}) {
  const rest = Math.max(0, limit - spent);
  const over = spent > limit;
  const percent = limit > 0 ? Math.round((spent / limit) * 100) : 0;
  const color = over ? design.red : design.card;

  return (
    <View style={styles.limitWrap}>
      <PieChart
        data={[
          { value: spent, color },
          { value: rest, color: design.tile },
        ]}
        donut
        radius={78}
        innerRadius={52}
        innerCircleColor={design.surface}
        centerLabelComponent={() => (
          <View style={styles.donutCenter}>
            <Text style={styles.limitPercent}>{percent}%</Text>
          </View>
        )}
      />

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

/** Динамика расходов по месяцам: столбик на месяц. */
export function MonthBarsChart({ points, language }: { points: MonthPoint[]; language: Language }) {
  const max = Math.max(...points.map((point) => point.amount), 1);

  return (
    <View style={styles.barsWrap}>
      <BarChart
        data={points.map((point) => ({
          value: point.amount,
          label: point.label,
          frontColor: point.isSelected ? design.card : '#9FB3DA',
        }))}
        barWidth={22}
        spacing={16}
        initialSpacing={10}
        maxValue={max}
        noOfSections={3}
        hideRules
        yAxisThickness={0}
        xAxisThickness={0}
        hideYAxisText
        height={130}
        barBorderTopLeftRadius={6}
        barBorderTopRightRadius={6}
        isAnimated
        xAxisLabelTextStyle={styles.monthLabel}
      />
    </View>
  );
}

/** Средний чек по категориям: горизонтальные полосы-столбики. */
export function AverageBars({
  items,
  currency,
  language,
}: {
  items: { key: string; label: string; average: number; count: number }[];
  currency: string;
  language: Language;
}) {
  const max = Math.max(...items.map((item) => item.average), 1);

  return (
    <View style={styles.averageList}>
      {items.map((item) => (
        <View key={item.key} style={styles.averageRow}>
          <View style={styles.averageTop}>
            <Text style={styles.averageName} numberOfLines={1}>
              {item.label}
            </Text>
            <Text style={styles.averageValue}>{formatMoney(item.average, currency, language)}</Text>
          </View>
          <View style={styles.averageTrack}>
            <View
              style={[
                styles.averageFill,
                { width: `${Math.max(6, Math.round((item.average / max) * 100))}%` },
              ]}
            />
          </View>
          <Text style={styles.averageCount}>{item.count}</Text>
        </View>
      ))}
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
  barsWrap: {
    alignItems: 'center',
    gap: 6,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 18,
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
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  leftText: {
    color: design.green,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  hiddenLabel: {
    color: 'transparent',
    fontSize: 1,
  },
  monthLabel: {
    color: design.muted,
    fontFamily: fonts.medium,
    fontSize: 10,
  },
  caption: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 11,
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
    width: 110,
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
  averageList: {
    gap: 12,
  },
  averageRow: {
    gap: 6,
  },
  averageTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  averageName: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  averageValue: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  averageTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: design.tile,
    overflow: 'hidden',
  },
  averageFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: design.card,
  },
  averageCount: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 11,
  },
});
