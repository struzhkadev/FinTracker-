/**
 * Карточка баланса по макету дизайнера (вариант с узором).
 *
 * Сверху плашка с иконкой кошелька, заголовок и шестерёнка (ведёт в «Остаток и
 * доход»), далее сумма, три колонки за тонкой рамкой, строки расшифровки с
 * иконками и плашка «Отложено в целях», которая открывает «Цели».
 *
 * Иконки — из `@expo/vector-icons`, узор — картинка `card-pattern.png`,
 * вырезанная из макета: ничего не рисуется текстом или фигурами.
 */
import { Feather } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import type { Language } from '@/i18n/types';
import { formatAmount, formatMoney, formatSignedAmount, toCents } from '@/lib/format';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

import cardPattern from '../../../../assets/ui/card-pattern.png';

type BalanceHeroProps = {
  balance: number;
  currency: string;
  language: Language;
  /** Доходы, расходы и остаток за выбранный месяц. */
  income: number;
  outcome: number;
  left: number;
  /** Списания подписок за месяц — они уже входят в расходы. */
  subscriptionsCharged: number;
  /** Плановый доход из профиля; null — не указан. */
  monthlyIncome: number | null;
  /** Отложено в целях в валюте профиля. */
  goalsSaved: number;
  /** Шестерёнка: настройка «Остаток и доход». */
  onEdit: () => void;
  /** Плашка «Отложено в целях»: переход в «Цели». */
  onOpenGoals: () => void;
};

export function BalanceHero({
  balance,
  currency,
  language,
  income,
  outcome,
  left,
  subscriptionsCharged,
  monthlyIncome,
  goalsSaved,
  onEdit,
  onOpenGoals,
}: BalanceHeroProps) {
  const { t } = useTranslation();
  // Округляем: иначе 29,98 - 29,979999 даёт «-0,00 BYN».
  const abovePlan = monthlyIncome === null ? null : toCents(income - monthlyIncome);

  return (
    <View style={styles.card}>
      <Image source={cardPattern} style={styles.pattern} resizeMode="cover" />

      <View style={styles.topRow}>
        <View style={styles.wallet}>
          <Feather name="credit-card" size={18} color={design.surface} />
        </View>

        <Text style={styles.caption}>{t('balance.current')}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('balance.editA11y')}
          onPress={onEdit}
          hitSlop={10}
          style={({ pressed }) => [styles.gear, pressed && styles.pressed]}>
          <Feather name="settings" size={18} color={design.surface} />
        </Pressable>
      </View>

      <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
        {formatMoney(balance, currency, language)}
      </Text>

      <View style={styles.stats}>
        {/* В макете внутри рамки суммы без валюты: три колонки должны дышать. */}
        <Stat label={t('analytics.income')} value={formatAmount(income, language)} />
        <View style={styles.statsDivider} />
        <Stat label={t('analytics.expenses')} value={formatAmount(outcome, language)} />
        <View style={styles.statsDivider} />
        <Stat label={t('balance.left')} value={formatSignedAmount(left, language)} />
      </View>

      {subscriptionsCharged > 0 ? (
        <Text style={styles.subscriptions}>
          {t('balance.subscriptionsCharged', {
            amount: formatMoney(subscriptionsCharged, currency, language),
          })}
        </Text>
      ) : null}

      <View style={styles.lines}>
        <IconLine
          icon="trending-up"
          text={t('balance.monthlyIncome', {
            amount:
              monthlyIncome === null
                ? t('balance.monthlyIncomeUnknown')
                : formatMoney(monthlyIncome, currency, language),
          })}
        />
        <IconLine
          icon="bar-chart-2"
          text={t('balance.incomeTotal', {
            amount: formatMoney(income, currency, language),
          })}
        />
        {abovePlan !== null ? (
          <IconLine
            icon="star"
            text={t('balance.incomeAbovePlan', {
              amount: formatMoney(abovePlan, currency, language),
            })}
          />
        ) : null}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('balance.goalsA11y')}
        onPress={onOpenGoals}
        style={({ pressed }) => [styles.goalsPill, pressed && styles.pressed]}>
        <Feather name="clock" size={16} color={design.surface} />
        <Text style={styles.goalsText} numberOfLines={1}>
          {t('balance.goalsSaved', { amount: formatMoney(goalsSaved, currency, language) })}
        </Text>
        <Feather name="chevron-right" size={18} color={design.surface} />
      </Pressable>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

function IconLine({ icon, text }: { icon: 'trending-up' | 'bar-chart-2' | 'star'; text: string }) {
  return (
    <View style={styles.line}>
      <Feather name={icon} size={15} color="#D5E0F5" />
      <Text style={styles.lineText} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    // Ровно цвет дизайнера #2E4C8C: узор выровнен по нему, кнопки и чипы тоже.
    backgroundColor: '#2E4C8C',
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    gap: 12,
    overflow: 'hidden',
  },
  pattern: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wallet: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  caption: {
    flex: 1,
    color: '#D5E0F5',
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  gear: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  pressed: {
    opacity: 0.75,
  },
  amount: {
    color: design.surface,
    fontFamily: fonts.bold,
    fontSize: 36,
    letterSpacing: -0.5,
    marginTop: -2,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  stat: {
    flex: 1,
    gap: 4,
    paddingHorizontal: 6,
  },
  statLabel: {
    color: '#C9D6EF',
    fontFamily: fonts.regular,
    fontSize: 11,
  },
  statValue: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  statsDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.22)',
    marginVertical: 2,
  },
  subscriptions: {
    color: design.surface,
    fontFamily: fonts.medium,
    fontSize: 13,
    marginTop: -4,
  },
  lines: {
    gap: 7,
    marginTop: -2,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  lineText: {
    flex: 1,
    color: design.surface,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  goalsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  goalsText: {
    flex: 1,
    color: design.surface,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
});
