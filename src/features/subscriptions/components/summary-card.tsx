import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { formatMoney } from '@/lib/format';
import { design, radii, softShadow } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type SummaryCardProps = {
  activeCount: number;
  monthlyTotal: number;
  currency: string;
};

export function SummaryCard({ activeCount, monthlyTotal, currency }: SummaryCardProps) {
  const { t, language } = useTranslation();

  return (
    <View style={styles.card}>
      <View style={styles.iconTile}>
        <Feather name="calendar" size={24} color={design.card} />
      </View>

      <View style={styles.column}>
        <Text style={styles.label} numberOfLines={1}>
          {t('subscriptions.activeCount')}
        </Text>
        <Text style={styles.count}>{activeCount}</Text>
      </View>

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
    backgroundColor: design.card,
    ...softShadow,
  },
  iconTile: {
    width: 46,
    height: 46,
    borderRadius: radii.icon,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.surface,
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
    color: design.onCardMuted,
    fontFamily: fonts.bold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.1,
  },
  count: {
    color: design.surface,
    fontFamily: fonts.bold,
    fontSize: 21,
    lineHeight: 26,
  },
  total: {
    color: design.surface,
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 26,
    letterSpacing: -0.3,
  },
});
