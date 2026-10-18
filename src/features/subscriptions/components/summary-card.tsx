import { StyleSheet, Text, View } from 'react-native';

import { formatMoney } from '@/lib/format';
import { useTranslation } from '@/i18n';

import { palette, radii } from '../palette';
import { CalendarIcon } from './icons';

type SummaryCardProps = {
  activeCount: number;
  monthlyTotal: number;
  currency: string;
};

/**
 * Блок сводки: слева количество активных подписок, справа сумма за месяц.
 *
 * Считается по всему списку, а не по выбранному фильтру: это состояние счёта,
 * а не результат фильтрации.
 */
export function SummaryCard({ activeCount, monthlyTotal, currency }: SummaryCardProps) {
  const { t, language } = useTranslation();

  return (
    <View style={styles.card}>
      <View style={styles.icon}>
        <CalendarIcon size={22} color={palette.accent} />
      </View>

      <View style={styles.column}>
        <Text style={styles.label}>{t('subscriptions.activeCount')}</Text>
        <Text style={styles.count}>{activeCount}</Text>
      </View>

      <View style={styles.divider} />

      <View style={[styles.column, styles.columnWide]}>
        <Text style={styles.label}>{t('subscriptions.monthlyTotal')}</Text>
        <Text style={styles.total} numberOfLines={2}>
          {formatMoney(monthlyTotal, currency, language)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: radii.card,
    backgroundColor: palette.accentSoft,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: radii.icon,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.card,
  },
  column: {
    flex: 0.8,
    gap: 2,
  },
  columnWide: {
    flex: 1.2,
  },
  label: {
    color: palette.text,
    fontSize: 12,
    lineHeight: 16,
  },
  count: {
    color: palette.text,
    fontSize: 26,
    fontWeight: '700',
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    marginVertical: 4,
    backgroundColor: palette.accentSofter,
  },
  total: {
    color: palette.text,
    fontSize: 24,
    fontWeight: '700',
  },
});
