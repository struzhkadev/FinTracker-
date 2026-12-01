import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import type { MonthSummary } from '@/features/money/logic';
import { useTranslation } from '@/i18n';
import { formatMoney } from '@/lib/format';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type FreeMoneySheetProps = {
  visible: boolean;
  currency: string;
  balance: number;
  goalsSaved: number;
  upcoming: number;
  free: number;
  summary: MonthSummary;
  onClose: () => void;
};

export function FreeMoneySheet({
  visible,
  currency,
  balance,
  goalsSaved,
  upcoming,
  free,
  summary,
  onClose,
}: FreeMoneySheetProps) {
  const { t, language } = useTranslation();

  return (
    <BottomSheet visible={visible} onClose={onClose} sheetStyle={styles.sheet}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}>
        <Text style={styles.title}>{t('home.hero.label')}</Text>
        <Text style={styles.total}>{formatMoney(free, currency, language)}</Text>

        <Text style={styles.groupTitle}>{t('home.free.howTitle')}</Text>

        <Row
          label={t('home.free.balance')}
          value={formatMoney(balance, currency, language)}
        />
        <Row
          label={t('home.free.goalsMinus')}
          value={formatMoney(goalsSaved > 0 ? -goalsSaved : 0, currency, language)}
        />
        <Row
          label={t('home.free.upcomingMinus')}
          value={formatMoney(upcoming > 0 ? -upcoming : 0, currency, language)}
        />

        <View style={styles.divider} />

        <Row
          label={t('home.free.free')}
          value={formatMoney(free, currency, language)}
          strong
        />

        <Text style={styles.groupTitle}>{t('home.free.monthTitle')}</Text>

        <Row
          label={t('home.free.income')}
          value={`+${formatMoney(summary.income, currency, language)}`}
        />
        <Row
          label={t('home.free.outcome')}
          value={formatMoney(summary.outcome > 0 ? -summary.outcome : 0, currency, language)}
        />
        <Row
          label={t('home.free.left')}
          value={formatMoney(summary.left, currency, language)}
          strong={summary.left < 0}
        />

        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={({ pressed }) => [styles.close, pressed && styles.closePressed]}>
          <Text style={styles.closeLabel}>{t('common.gotIt')}</Text>
        </Pressable>
      </ScrollView>
    </BottomSheet>
  );
}

function Row({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, strong && styles.rowLabelStrong]}>{label}</Text>
      </View>
      <Text style={[styles.rowValue, strong && styles.rowValueStrong]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    maxHeight: '88%',
    paddingHorizontal: 0,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 12,
  },
  title: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  total: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 32,
  },
  groupTitle: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 16,
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    color: design.ink,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  rowLabelStrong: {
    fontFamily: fonts.bold,
  },
  rowValue: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  rowValueStrong: {
    fontSize: 17,
    fontFamily: fonts.bold,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: design.border,
  },
  close: {
    marginTop: 8,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: design.card,
  },
  closePressed: {
    opacity: 0.85,
  },
  closeLabel: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
});
