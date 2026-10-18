import { StyleSheet, Text, View } from 'react-native';

import { weekdayLabels } from '@/i18n/dates';
import { useTranslation } from '@/i18n';
import { formatMoney } from '@/lib/format';
import { palette } from '@/theme/palette';

import { endOfMonth, startOfMonth, type CalendarPayment } from '../logic';

type PaymentsCalendarProps = {
  month: Date;
  payments: CalendarPayment[];
  currency: string;
  now: Date;
  /** Подпись под списком: итог месяца и пояснение про расчётные даты. */
  note?: string;
};

/**
 * Календарь списаний: сетка месяца, где отмечены дни платежей, и список
 * «15-го — Netflix» под ней.
 *
 * Неделя начинается с понедельника: так к нему привыкли, а `getDay()` в JS
 * считает воскресенье первым — отсюда сдвиг `(day + 6) % 7`.
 */
export function PaymentsCalendar({ month, payments, currency, now, note }: PaymentsCalendarProps) {
  const { t, language } = useTranslation();
  const weekdays = weekdayLabels(language);
  const first = startOfMonth(month);
  const leading = (first.getDay() + 6) % 7;
  const daysInMonth = endOfMonth(month).getDate();
  const paidDays = new Set(
    payments.filter((payment) => !payment.isProjected).map((payment) => payment.day),
  );
  const upcomingDays = new Set(
    payments.filter((payment) => payment.isProjected).map((payment) => payment.day),
  );
  const isCurrentMonth =
    month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();

  const cells: (number | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  return (
    <View style={styles.wrapper}>
      <View style={styles.weekdays}>
        {weekdays.map((day) => (
          <Text key={day} style={styles.weekday}>
            {day}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((day, index) => {
          const isPaid = day !== null && paidDays.has(day);
          const isUpcoming = day !== null && upcomingDays.has(day);
          const isToday = isCurrentMonth && day === now.getDate();

          return (
            <View key={index} style={styles.cell}>
              {day === null ? null : (
                <View
                  style={[
                    styles.day,
                    // Сегодня — только обводка, даже если на этот день приходится
                    // списание: залитый круг читался бы как «сегодня оплата».
                    // Оплаченное — залитый круг, предстоящее — обведённый.
                    isToday
                      ? styles.dayToday
                      : isPaid
                        ? styles.dayPayment
                        : isUpcoming
                          ? styles.dayUpcoming
                          : null,
                  ]}>
                  <Text
                    style={[
                      styles.dayText,
                      !isToday && isPaid && styles.dayTextPayment,
                      isToday && styles.dayTextToday,
                      !isToday && isUpcoming && styles.dayTextUpcoming,
                    ]}
                    numberOfLines={1}>
                    {day}
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {payments.length > 0 ? (
        <View style={styles.list}>
          {payments.map((payment) => (
            <View key={payment.id} style={styles.row}>
              <Text style={styles.dayLabel}>{t('analytics.calendar.day', { day: payment.day })}</Text>
              <Text style={styles.name} numberOfLines={1}>
                {payment.name}
              </Text>
              <Text style={styles.amount}>
                {formatMoney(payment.amount, currency, language)}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.empty}>{t('analytics.calendar.empty')}</Text>
      )}

      {note ? <Text style={styles.note}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 12,
  },
  weekdays: {
    flexDirection: 'row',
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    color: palette.textMuted,
    fontSize: 11,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    width: 30,
    height: 30,
    // Круг, а не квадрат. Большой радиус обрезается до половины стороны, поэтому
    // форма останется круглой даже если размер когда-нибудь поменяется.
    borderRadius: 999,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayPayment: {
    backgroundColor: palette.accent,
  },
  dayUpcoming: {
    borderWidth: 2,
    borderColor: palette.accent,
  },
  dayToday: {
    borderWidth: 2,
    borderColor: palette.accent,
  },
  dayText: {
    color: palette.text,
    fontSize: 12,
  },
  dayTextToday: {
    color: palette.accent,
    fontWeight: '700',
  },
  dayTextUpcoming: {
    color: palette.accent,
    fontWeight: '700',
  },
  dayTextPayment: {
    color: palette.card,
    fontWeight: '700',
  },
  list: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dayLabel: {
    width: 44,
    color: palette.textMuted,
    fontSize: 13,
  },
  name: {
    flex: 1,
    color: palette.text,
    fontSize: 14,
  },
  amount: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '600',
  },
  empty: {
    color: palette.textMuted,
    fontSize: 13,
  },
  note: {
    color: palette.textMuted,
    fontSize: 12,
    lineHeight: 16,
  },
});
