import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatAmount, formatMoney, formatSignedAmount } from '@/lib/format';
import type { MonthSummary } from '@/features/money/logic';
import { palette, radii, softShadow } from '@/theme/palette';

type BalanceCardProps = {
  balance: number;
  currency: string;
  summary: MonthSummary;
  /** Сколько уже отложено по целям — чтобы было видно, что из баланса свободно. */
  goalsSaved: number;
  /** Месячный доход из профиля; null — не указан. */
  monthlyIncome: number | null;
  onEditMoney: () => void;
  onOpenGoals: () => void;
};

/**
 * Шапка экрана «Баланс».
 *
 * Показывает живой остаток (начальный плюс доходы минус расходы), итоги
 * выбранного месяца и сумму, отложенную в целях.
 */
export function BalanceCard({
  balance,
  currency,
  summary,
  goalsSaved,
  monthlyIncome,
  onEditMoney,
  onOpenGoals,
}: BalanceCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.topText}>
          <Text style={styles.label}>Текущий баланс</Text>
          <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(balance, currency)}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Уточнить остаток и доход"
          onPress={onEditMoney}
          style={({ pressed }) => [styles.edit, pressed && styles.editPressed]}>
          <Text style={styles.editLabel}>уточнить</Text>
        </Pressable>
      </View>

      <View style={styles.metrics}>
        <Metric label="Доходы" value={formatAmount(summary.income)} />
        <View style={styles.divider} />
        <Metric label="Расходы" value={formatAmount(summary.outcome)} />
        <View style={styles.divider} />
        <Metric label="Осталось" value={formatSignedAmount(summary.left)} />
      </View>

      {/* Расшифровка «Расходов»: без неё непонятно, откуда взялась сумма. */}
      {summary.subscriptionsCharged > 0 ? (
        <Text style={styles.breakdown}>
          В том числе списания подписок {formatAmount(summary.subscriptionsCharged)}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Уточнить остаток и доход"
        onPress={onEditMoney}
        style={({ pressed }) => [styles.metaRow, pressed && styles.metaRowPressed]}>
        <View style={styles.metaText}>
          <Text style={styles.meta}>
            Доход в месяц:{' '}
            {monthlyIncome === null ? 'не указан' : formatMoney(monthlyIncome, currency)}
          </Text>

          {/* Сверка плана с фактом: без неё план и реальность живут врозь. */}
          {summary.planDiff !== null ? (
            <Text style={styles.breakdown}>
              Факт {formatAmount(summary.income)} · {summary.planDiff >= 0 ? '+' : '−'}
              {formatAmount(Math.abs(summary.planDiff))} к плану
            </Text>
          ) : null}
        </View>
        <Text style={styles.metaChevron}>›</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Открыть цели и пополнить накопления"
        onPress={onOpenGoals}
        style={({ pressed }) => [styles.metaRow, pressed && styles.metaRowPressed]}>
        <Text style={styles.meta}>Отложено в целях: {formatMoney(goalsSaved, currency)}</Text>
        <Text style={styles.metaChevron}>›</Text>
      </Pressable>
    </View>
  );
}

/** Валюта указана один раз в остатке, поэтому в метриках суммы идут без неё. */
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.accent,
    borderRadius: radii.card,
    padding: 20,
    gap: 14,
    ...softShadow,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  topText: {
    flex: 1,
    gap: 4,
  },
  label: {
    color: palette.onAccentMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  amount: {
    color: palette.card,
    fontSize: 30,
    fontWeight: '700',
  },
  edit: {
    borderRadius: radii.button,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.onAccentFaint,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  editPressed: {
    opacity: 0.7,
  },
  editLabel: {
    color: palette.card,
    fontSize: 13,
    fontWeight: '600',
  },
  metrics: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metric: {
    flex: 1,
    gap: 2,
  },
  metricLabel: {
    color: palette.onAccentMuted,
    fontSize: 12,
  },
  metricValue: {
    color: palette.card,
    fontSize: 15,
    fontWeight: '600',
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
    marginHorizontal: 10,
    backgroundColor: palette.onAccentFaint,
  },
  meta: {
    color: palette.onAccentMuted,
    fontSize: 13,
  },
  breakdown: {
    color: palette.onAccentMuted,
    fontSize: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    flex: 1,
    gap: 2,
  },
  metaRowPressed: {
    opacity: 0.7,
  },
  metaChevron: {
    color: palette.onAccentMuted,
    fontSize: 18,
    fontWeight: '600',
  },
});
