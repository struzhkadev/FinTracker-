import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatAmount, formatMoney, formatSignedAmount } from '@/lib/format';
import type { MonthSummary } from '@/features/money/logic';
import { useTranslation } from '@/i18n';
import type { Language } from '@/i18n/types';
import { palette, radii, softShadow } from '@/theme/palette';

type BalanceCardProps = {
  balance: number;
  currency: string;
  /** Язык нужен суммам: разделители разрядов и дробной части у ru и en разные. */
  language: Language;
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
  language,
  summary,
  goalsSaved,
  monthlyIncome,
  onEditMoney,
  onOpenGoals,
}: BalanceCardProps) {
  const { t } = useTranslation();
  const planDiff =
    summary.planDiff === null
      ? null
      : t('balance.planDiff', {
          fact: formatAmount(summary.income, language),
          diff: `${summary.planDiff >= 0 ? '+' : '−'}${formatAmount(
            Math.abs(summary.planDiff),
            language,
          )}`,
        });

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.topText}>
          <Text style={styles.label}>{t('balance.current')}</Text>
          <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(balance, currency, language)}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('balance.editA11y')}
          onPress={onEditMoney}
          style={({ pressed }) => [styles.edit, pressed && styles.editPressed]}>
          <Text style={styles.editLabel}>{t('balance.edit')}</Text>
        </Pressable>
      </View>

      <View style={styles.metrics}>
        <Metric label={t('analytics.income')} value={formatAmount(summary.income, language)} />
        <View style={styles.divider} />
        <Metric label={t('analytics.expenses')} value={formatAmount(summary.outcome, language)} />
        <View style={styles.divider} />
        <Metric
          label={t('balance.left')}
          value={formatSignedAmount(summary.left, language)}
        />
      </View>

      {/* Расшифровка «Расходов»: без неё непонятно, откуда взялась сумма. */}
      {summary.subscriptionsCharged > 0 ? (
        <Text style={styles.breakdown}>
          {t('balance.subscriptionsIncluded', {
            amount: formatAmount(summary.subscriptionsCharged, language),
          })}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('balance.editA11y')}
        onPress={onEditMoney}
        style={({ pressed }) => [styles.metaRow, pressed && styles.metaRowPressed]}>
        <View style={styles.metaText}>
          <Text style={styles.meta}>
            {t('balance.monthlyIncome', {
              amount:
                monthlyIncome === null
                  ? t('balance.monthlyIncomeUnknown')
                  : formatMoney(monthlyIncome, currency, language),
            })}
          </Text>

          {/* Сверка плана с фактом: без неё план и реальность живут врозь. */}
          {planDiff !== null ? <Text style={styles.breakdown}>{planDiff}</Text> : null}
        </View>
        <Text style={styles.metaChevron}>›</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('balance.goalsA11y')}
        onPress={onOpenGoals}
        style={({ pressed }) => [styles.metaRow, pressed && styles.metaRowPressed]}>
        <Text style={styles.meta}>
          {t('balance.goalsSaved', {
            amount: formatMoney(goalsSaved, currency, language),
          })}
        </Text>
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
