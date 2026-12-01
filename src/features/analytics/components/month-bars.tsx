import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Rect } from 'react-native-svg';

import type { Language } from '@/i18n/types';
import { formatMoney } from '@/lib/format';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

export type MonthBarPoint = {
  key: string;
  label: string;
  income: number;
  expense: number;
  title: string;
};

const MONTH_WIDTH = 72;
const CHART_HEIGHT = 168;
const BAR_WIDTH = 16;
const BAR_GAP = 6;
const AXIS_WIDTH = 44;
const WINDOW_MONTHS = 4;

function formatAxisTick(value: number): string {
  if (value === 0) return '0';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(Math.round(value));
}

type MonthBarsProps = {
  points: MonthBarPoint[];
  focusKey?: string | null;
  selectedKey: string | null;
  onSelect: (key: string) => void;
  incomeLabel: string;
  expenseLabel: string;
  currency: string;
  language: Language;
  emptyLabel: string;
};

export function MonthBars({
  points,
  focusKey,
  selectedKey,
  onSelect,
  incomeLabel,
  expenseLabel,
  currency,
  language,
  emptyLabel,
}: MonthBarsProps) {
  const scrollRef = useRef<ScrollView | null>(null);
  const didInitialScroll = useRef(false);
  const hasData = points.some((point) => point.income > 0 || point.expense > 0);

  useEffect(() => {
    if (!focusKey) return;
    const index = points.findIndex((point) => point.key === focusKey);
    if (index < 0) return;

    const maxOffset = Math.max(0, points.length - WINDOW_MONTHS) * MONTH_WIDTH;
    const target = Math.max(0, Math.min(maxOffset, (index - WINDOW_MONTHS + 1) * MONTH_WIDTH));
    scrollRef.current?.scrollTo({ x: target, animated: true });
  }, [focusKey, points]);

  if (!hasData) return <Text style={styles.empty}>{emptyLabel}</Text>;

  const max = Math.max(...points.flatMap((point) => [point.income, point.expense]), 1);
  const axis = [max, max / 2, 0];
  const contentWidth = points.length * MONTH_WIDTH;
  const windowWidth = Math.min(points.length, WINDOW_MONTHS) * MONTH_WIDTH;
  const selected = points.find((point) => point.key === selectedKey) ?? null;

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <View style={[styles.axis, { height: CHART_HEIGHT }]}>
          {axis.map((value, index) => (
            <Text key={index} style={styles.axisLabel} numberOfLines={1}>
              {formatAxisTick(value)}
            </Text>
          ))}
        </View>

        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onLayout={() => {
            if (didInitialScroll.current || points.length <= WINDOW_MONTHS) return;
            didInitialScroll.current = true;
            scrollRef.current?.scrollTo({
              x: (points.length - WINDOW_MONTHS) * MONTH_WIDTH,
              animated: false,
            });
          }}
          style={{ width: windowWidth }}>
          <View style={{ width: contentWidth }}>
            <Svg width={contentWidth} height={CHART_HEIGHT}>
              {axis.map((value, index) => {
                const y = CHART_HEIGHT - (value / max) * (CHART_HEIGHT - 10);
                return (
                  <Line
                    key={index}
                    x1={0}
                    y1={y}
                    x2={contentWidth}
                    y2={y}
                    stroke="#E1EAF9"
                    strokeWidth={1}
                    strokeDasharray={index === axis.length - 1 ? undefined : '4 6'}
                  />
                );
              })}

              {points.map((point, index) => {
                const center = index * MONTH_WIDTH + MONTH_WIDTH / 2;
                const rawIncomeH = (point.income / max) * (CHART_HEIGHT - 10);
                const rawExpenseH = (point.expense / max) * (CHART_HEIGHT - 10);
                const incomeH = point.income > 0 ? Math.max(3, rawIncomeH) : 0;
                const expenseH = point.expense > 0 ? Math.max(3, rawExpenseH) : 0;
                const active = !selectedKey || point.key === selectedKey;

                return (
                  <G key={point.key} opacity={active ? 1 : 0.4}>
                    <Rect
                      x={center - BAR_GAP / 2 - BAR_WIDTH}
                      y={CHART_HEIGHT - incomeH}
                      width={BAR_WIDTH}
                      height={incomeH}
                      rx={5}
                      fill={design.green}
                    />
                    <Rect
                      x={center + BAR_GAP / 2}
                      y={CHART_HEIGHT - expenseH}
                      width={BAR_WIDTH}
                      height={expenseH}
                      rx={5}
                      fill={design.red}
                    />
                  </G>
                );
              })}
            </Svg>

            <View style={styles.labelsRow}>
              {points.map((point) => (
                <Text
                  key={point.key}
                  style={[styles.monthLabel, point.key === selectedKey && styles.monthLabelActive]}
                  numberOfLines={1}>
                  {point.label}
                </Text>
              ))}
            </View>

            {points.map((point, index) => (
              <Pressable
                key={`touch-${point.key}`}
                accessibilityRole="button"
                accessibilityLabel={point.title}
                onPress={() => onSelect(point.key)}
                style={[
                  styles.touchArea,
                  { left: index * MONTH_WIDTH, width: MONTH_WIDTH },
                  point.key === selectedKey && styles.touchAreaActive,
                ]}
              />
            ))}
          </View>
        </ScrollView>
      </View>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: design.green }]} />
          <Text style={styles.legendText}>{incomeLabel}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: design.red }]} />
          <Text style={styles.legendText}>{expenseLabel}</Text>
        </View>
      </View>

      {selected ? (
        <View style={styles.details}>
          <Text style={styles.detailsMonth}>{selected.title}</Text>
          <Text style={styles.detailsText}>
            {expenseLabel}: {formatMoney(selected.expense, currency, language)} · {incomeLabel}:{' '}
            {formatMoney(selected.income, currency, language)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  axis: {
    width: AXIS_WIDTH,
    justifyContent: 'space-between',
    paddingTop: 4,
    paddingBottom: 2,
  },
  axisLabel: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 10,
    textAlign: 'right',
    paddingRight: 6,
  },
  touchArea: {
    position: 'absolute',
    top: 0,
    height: CHART_HEIGHT,
    borderRadius: 10,
  },
  touchAreaActive: {
    backgroundColor: 'rgba(46,76,140,0.07)',
  },
  labelsRow: {
    flexDirection: 'row',
    paddingTop: 4,
  },
  monthLabel: {
    width: MONTH_WIDTH,
    textAlign: 'center',
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 10,
  },
  monthLabelActive: {
    color: design.card,
    fontFamily: fonts.semibold,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 18,
    justifyContent: 'center',
    paddingTop: 2,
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
  details: {
    marginTop: 4,
    padding: 10,
    borderRadius: 12,
    backgroundColor: design.tile,
    gap: 2,
  },
  detailsMonth: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  detailsText: {
    color: design.ink,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  empty: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
});
