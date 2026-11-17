import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { formatMoney } from '@/lib/format';
import { useTranslation } from '@/i18n';
import { palette, radii, softShadow } from '@/theme/palette';

type SummaryCardProps = {
  activeCount: number;
  monthlyTotal: number;
  currency: string;
};

/**
 * Тёмно-синий блок сводки из макета: слева количество активных подписок,
 * справа сумма за месяц.
 *
 * Считается по всему списку, а не по выбранному фильтру: это состояние счёта,
 * а не результат фильтрации. Сумма поджата `adjustsFontSizeToFit`, потому что
 * она не помещается в колонку при трёхзначных значениях.
 */
export function SummaryCard({ activeCount, monthlyTotal, currency }: SummaryCardProps) {
  const { t, language } = useTranslation();

  return (
    <View style={styles.card}>
      <View style={styles.iconTile}>
        <Feather name="calendar" size={24} color={palette.navy} />
      </View>

      <View style={styles.column}>
        <Text style={styles.label} numberOfLines={1}>
          {t('subscriptions.activeCount')}
        </Text>
        <Text style={styles.count}>{activeCount}</Text>
      </View>

      {/* Белая черта между колонками, как в макете. */}
      <View style={styles.divider} />

      <View style={[styles.column, styles.columnWide]}>
        <Text style={styles.label} numberOfLines={1}>
          {t('subscriptions.monthlyTotal')}
        </Text>
        <Text
          style={styles.total}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}>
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
    paddingVertical: 13,
    paddingHorizontal: 13,
    borderRadius: radii.card,
    backgroundColor: palette.navy,
    ...softShadow,
  },
  iconTile: {
    width: 46,
    height: 46,
    borderRadius: radii.icon,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.card,
  },
  column: {
    flex: 0.9,
    gap: 1,
  },
  columnWide: {
    flex: 1.1,
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    marginVertical: 2,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  label: {
    color: palette.onAccentMuted,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  count: {
    color: '#FFFFFF',
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '800',
  },
  total: {
    color: '#FFFFFF',
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
});
