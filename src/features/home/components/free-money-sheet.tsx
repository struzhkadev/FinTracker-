import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { MonthSummary } from '@/features/money/logic';
import { useTranslation } from '@/i18n';
import { formatAmount, formatMoney } from '@/lib/format';
import { palette, radii, softShadow } from '@/theme/palette';

type FreeMoneySheetProps = {
  visible: boolean;
  currency: string;
  /** Живой остаток по всем записям. */
  balance: number;
  /** Отложено в целях. */
  goalsSaved: number;
  /** Спишут до конца месяца по графику подписок. */
  upcoming: number;
  /** `balance − goalsSaved − upcoming`. */
  free: number;
  summary: MonthSummary;
  onClose: () => void;
};

/**
 * Расшифровка главной цифры на Главной.
 *
 * На карточке остаётся только «Свободно сейчас» и одна человеческая строка, а
 * вся арифметика живёт здесь: каждая строка с пояснением, из чего она взялась.
 * Так дашборд не превращается в таблицу, но любую цифру можно проверить.
 */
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
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />

          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            bounces={false}>
            <Text style={styles.title}>{t('home.hero.label')}</Text>
            <Text style={styles.total}>{formatMoney(free, currency, language)}</Text>
            <Text style={styles.subtitle}>{t('home.free.subtitle')}</Text>

            <Text style={styles.groupTitle}>{t('home.free.howTitle')}</Text>

            <Row
              label={t('home.free.balance')}
              hint={t('home.free.balanceHint')}
              value={formatMoney(balance, currency, language)}
            />
            <Row
              label={t('home.free.goalsMinus')}
              hint={t('home.free.goalsMinusHint')}
              value={`− ${formatMoney(goalsSaved, currency, language)}`}
            />
            <Row
              label={t('home.free.upcomingMinus')}
              hint={t('home.free.upcomingMinusHint')}
              value={`− ${formatMoney(upcoming, currency, language)}`}
            />

            <View style={styles.divider} />

            <Row
              label={t('home.free.free')}
              hint={t('home.free.freeHint')}
              value={formatMoney(free, currency, language)}
              strong
            />

            <Text style={styles.groupTitle}>{t('home.free.monthTitle')}</Text>

            <Row
              label={t('home.free.income')}
              hint={t('home.free.incomeHint')}
              value={`+ ${formatMoney(summary.income, currency, language)}`}
            />
            <Row
              label={t('home.free.outcome')}
              hint={t('home.free.outcomeHint')}
              value={`− ${formatMoney(summary.outcome, currency, language)}`}
            />
            <Row
              label={t('home.free.left')}
              hint={t('home.free.leftHint')}
              value={formatMoney(summary.left, currency, language)}
              strong={summary.left < 0}
            />

            {summary.subscriptionsCharged > 0 ? (
              <Text style={styles.note}>
                {t('home.free.note', {
                  charged: formatAmount(summary.subscriptionsCharged, language),
                  planned: formatAmount(summary.subscriptionsPlanned, language),
                })}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [styles.close, pressed && styles.closePressed]}>
              <Text style={styles.closeLabel}>{t('common.gotIt')}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** Строка расшифровки: название, значение и объяснение под ним. */
function Row({
  label,
  hint,
  value,
  strong = false,
}: {
  label: string;
  hint: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, strong && styles.rowLabelStrong]}>{label}</Text>
        <Text style={styles.rowHint}>{hint}</Text>
      </View>
      <Text style={[styles.rowValue, strong && styles.rowValueStrong]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    maxHeight: '88%',
    backgroundColor: palette.background,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
    paddingTop: 8,
    ...softShadow,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.border,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 12,
  },
  title: {
    color: palette.textMuted,
    fontSize: 14,
  },
  total: {
    color: palette.text,
    fontSize: 32,
    fontWeight: '700',
  },
  subtitle: {
    color: palette.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  groupTitle: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '700',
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
    color: palette.text,
    fontSize: 15,
  },
  rowLabelStrong: {
    fontWeight: '700',
  },
  rowHint: {
    color: palette.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  rowValue: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '600',
  },
  rowValueStrong: {
    fontSize: 17,
    fontWeight: '700',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.border,
  },
  note: {
    color: palette.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  close: {
    marginTop: 8,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    backgroundColor: palette.accent,
  },
  closePressed: {
    opacity: 0.85,
  },
  closeLabel: {
    color: palette.card,
    fontSize: 16,
    fontWeight: '600',
  },
});
