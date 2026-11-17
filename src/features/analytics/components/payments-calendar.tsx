import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { weekdayLabels } from '@/i18n/dates';
import { formatDayAndMonth, formatMoney } from '@/lib/format';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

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
 * Календарь списаний: сетка месяца, где кружок означает списание.
 *
 * Список платежей не висит под сеткой постоянно — он занимал пол-экрана и
 * повторял то, что и так видно по кружкам. Вместо этого по нажатию на день
 * внизу появляется подсказка: что именно списали в этот день и сколько.
 *
 * Неделя начинается с понедельника: так к нему привыкли, а `getDay()` в JS
 * считает воскресенье первым — отсюда сдвиг `(day + 6) % 7`.
 */
export function PaymentsCalendar({ month, payments, currency, now, note }: PaymentsCalendarProps) {
  const { t, language } = useTranslation();
  const weekdays = weekdayLabels(language);
  /** День, по которому нажали; null — подсказка скрыта. */
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const first = startOfMonth(month);
  const leading = (first.getDay() + 6) % 7;
  const daysInMonth = endOfMonth(month).getDate();
  const isCurrentMonth =
    month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();

  const paymentsByDay = new Map<number, CalendarPayment[]>();
  for (const payment of payments) {
    const list = paymentsByDay.get(payment.day) ?? [];
    list.push(payment);
    paymentsByDay.set(payment.day, list);
  }

  const selectedPayments = selectedDay === null ? null : paymentsByDay.get(selectedDay) ?? [];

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
          if (day === null) return <View key={index} style={styles.cell} />;

          const hasPayment = paymentsByDay.has(day);
          const isToday = isCurrentMonth && day === now.getDate();
          const isSelected = selectedDay === day;

          const circle = (
            <View
              style={[
                styles.day,
                // Одна фигура и два цвета: залитый круг — день со списанием (и
                // прошедший, и будущий), обводка — только «сегодня». Если
                // списание приходится на сегодня, круг всё равно обведён:
                // платеж видно в «Подписках» и в напоминании.
                isToday ? styles.dayToday : hasPayment ? styles.dayPayment : null,
              ]}>
              <Text
                style={[
                  styles.dayText,
                  isToday && styles.dayTextToday,
                  !isToday && hasPayment && styles.dayTextPayment,
                ]}
                numberOfLines={1}>
                {day}
              </Text>
            </View>
          );

          return (
            <View key={index} style={styles.cell}>
              {hasPayment ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('analytics.calendar.a11y', {
                    date: formatDayAndMonth(
                      new Date(month.getFullYear(), month.getMonth(), day),
                      language,
                    ),
                  })}
                  // Повторное нажатие закрывает подсказку: экран не обрастает
                  // постоянным блоком, который нужно куда-то девать.
                  onPress={() => setSelectedDay(isSelected ? null : day)}
                  hitSlop={6}>
                  {circle}
                </Pressable>
              ) : (
                circle
              )}
            </View>
          );
        })}
      </View>

      {selectedPayments && selectedPayments.length > 0 ? (
        <View style={styles.hint}>
          <Text style={styles.hintDate}>
            {formatDayAndMonth(new Date(month.getFullYear(), month.getMonth(), selectedDay ?? 1), language)}
          </Text>
          {selectedPayments.map((payment) => (
            <View key={payment.id} style={styles.hintRow}>
              <Text style={styles.hintName} numberOfLines={1}>
                {payment.name}
                {/* Подпись «списано / предстоит»: без неё непонятно, факт это или план. */}
                <Text style={styles.hintStatus}>
                  {payment.isProjected
                    ? t('analytics.calendar.projected')
                    : t('analytics.calendar.charged')}
                </Text>
              </Text>
              <Text style={styles.hintAmount}>{formatMoney(payment.amount, currency, language)}</Text>
            </View>
          ))}
        </View>
      ) : payments.length === 0 ? (
        <Text style={styles.empty}>{t('analytics.calendar.empty')}</Text>
      ) : null}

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
    color: design.muted,
    fontFamily: fonts.regular,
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
    width: 32,
    height: 32,
    // Ровно половина стороны — это и есть круг. Без клипа: на Android
    // `overflow: 'hidden'` обрезал цифру внутри залитого дня.
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayPayment: {
    backgroundColor: design.card,
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  dayToday: {
    borderWidth: 1.5,
    borderColor: design.card,
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  dayText: {
    color: design.ink,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  dayTextToday: {
    color: design.card,
    fontFamily: fonts.semibold,
  },
  dayTextPayment: {
    color: design.surface,
    fontFamily: fonts.semibold,
  },
  hint: {
    gap: 6,
    padding: 12,
    borderRadius: 14,
    backgroundColor: design.tile,
  },
  hintDate: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hintName: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  /** Подпись «списано / предстоит» — тише названия, но читаемо. */
  hintStatus: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  hintAmount: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  hintIdle: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  empty: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  note: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
  },
});
