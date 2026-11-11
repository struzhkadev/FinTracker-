/**
 * Тёмно-синяя карточка «Доступно в этом месяце» с макета Главной.
 *
 * Внутри: крупная сумма, за тонкой линией — две колонки с фактом месяца
 * («Расходы за месяц») и суммой лимитов («Лимиты на месяц»). Узор на карточке —
 * тот же `card-pattern.png`, что на карточке Баланса: это одна и та же
 * поверхность из макетов, поэтому фон не рисуется фигурами.
 *
 * Нажатие открывает расшифровку свободной суммы — она считает разницу между
 * балансом, целями и будущими списаниями.
 */
import { Feather } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import type { Language } from '@/i18n/types';
import { formatMoney } from '@/lib/format';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

import cardPattern from '../../../../assets/ui/card-pattern.png';

type HomeHeroProps = {
  /** Сколько доступно в этом месяце. */
  available: number;
  /** Факт доходов за месяц. */
  income: number;
  /** Факт трат за месяц. */
  expenses: number;
  currency: string;
  language: Language;
  onPress: () => void;
  /** Значок «?»: объясняет, из чего складывается «Доступно». */
  onExplain: () => void;
};

export function HomeHero({
  available,
  income,
  expenses,
  currency,
  language,
  onPress,
  onExplain,
}: HomeHeroProps) {
  const { t } = useTranslation();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('home.hero.a11y')}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <Image source={cardPattern} style={StyleSheet.absoluteFill} resizeMode="cover" />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('home.availableInfoTitle')}
        onPress={onExplain}
        hitSlop={10}
        style={({ pressed }) => [styles.help, pressed && styles.pressed]}>
        <Feather name="help-circle" size={18} color="rgba(255,255,255,0.85)" />
      </Pressable>

      <Text style={styles.label}>{t('home.availableThisMonth')}</Text>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {formatMoney(available, currency, language)}
      </Text>

      <View style={styles.divider} />

      <View style={styles.columns}>
        <View style={styles.column}>
          <Text style={styles.columnLabel}>{t('home.incomeMonth')}</Text>
          <Text style={styles.columnValue} numberOfLines={1}>
            {formatMoney(income, currency, language)}
          </Text>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.column}>
          <Text style={styles.columnLabel}>{t('home.expensesMonth')}</Text>
          <Text style={styles.columnValue} numberOfLines={1}>
            {formatMoney(expenses, currency, language)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: design.card,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.94,
  },
  /** Значок «?» в правом верхнем углу карточки. */
  help: {
    position: 'absolute',
    top: 10,
    right: 12,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: 'rgba(255,255,255,0.78)',
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  value: {
    marginTop: 6,
    color: design.surface,
    fontFamily: fonts.bold,
    fontSize: 32,
    letterSpacing: -0.5,
  },
  divider: {
    height: 1,
    marginTop: 16,
    marginBottom: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  column: {
    flex: 1,
    gap: 6,
  },
  columnLabel: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: fonts.medium,
    fontSize: 11,
  },
  columnValue: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  verticalDivider: {
    width: 1,
    alignSelf: 'stretch',
    marginVertical: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
});
