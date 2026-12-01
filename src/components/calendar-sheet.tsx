import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import { useTranslation } from '@/i18n';
import { monthName, weekdayLabels } from '@/i18n/dates';
import { atNoon, isSameDay } from '@/lib/date';
import { formatFullDate } from '@/lib/format';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type CalendarSheetProps = {
  value: Date;
  minDate?: Date;
  maxDate?: Date;
  onClose: () => void;
  onSelect: (date: Date) => void;
};

export function CalendarSheet({ value, minDate, maxDate, onClose, onSelect }: CalendarSheetProps) {
  const { t, language } = useTranslation();
  const weekdays = weekdayLabels(language);
  const [month, setMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));
  const today = new Date();

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const first = new Date(year, monthIndex, 1);
  // Shift JS getDay() (Sun=0) to Mon=0.
  const leading = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  function canGo(delta: number): boolean {
    const target = new Date(year, monthIndex + delta, 1);
    if (minDate && target < new Date(minDate.getFullYear(), minDate.getMonth(), 1)) return false;
    if (maxDate && target > new Date(maxDate.getFullYear(), maxDate.getMonth(), 1)) return false;
    return true;
  }

  function isDateDisabled(date: Date): boolean {
    if (minDate && startOfDay(date) < startOfDay(minDate)) return true;
    if (maxDate && startOfDay(date) > startOfDay(maxDate)) return true;
    return false;
  }

  function isDisabled(day: number): boolean {
    return isDateDisabled(new Date(year, monthIndex, day));
  }

  const todayDisabled = isDateDisabled(today);

  function pick(day: number) {
    // Store local noon (12:00) so UTC conversion cannot shift the date by a day.
    onSelect(new Date(year, monthIndex, day, 12));
  }

  return (
    <BottomSheet onClose={onClose} closeLabel={t('calendar.close')} sheetStyle={styles.sheet}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('calendar.prev')}
          accessibilityState={{ disabled: !canGo(-1) }}
          disabled={!canGo(-1)}
          onPress={() => setMonth(new Date(year, monthIndex - 1, 1))}
          style={[styles.navButton, !canGo(-1) && styles.navButtonDisabled]}>
          <Text style={styles.navText}>‹</Text>
        </Pressable>

        <Text style={styles.monthLabel}>
          {monthName(language, monthIndex, 'title')} {year}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('calendar.next')}
          accessibilityState={{ disabled: !canGo(1) }}
          disabled={!canGo(1)}
          onPress={() => setMonth(new Date(year, monthIndex + 1, 1))}
          style={[styles.navButton, !canGo(1) && styles.navButtonDisabled]}>
          <Text style={styles.navText}>›</Text>
        </Pressable>
      </View>

      <View style={styles.weekdays}>
        {weekdays.map((weekday) => (
          <Text key={weekday} style={styles.weekday}>
            {weekday}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((day, index) => {
          const selected = day !== null && isSameDay(new Date(year, monthIndex, day), value);
          const isToday = day !== null && isSameDay(new Date(year, monthIndex, day), today);
          const disabled = day === null || isDisabled(day);

          return (
            <View key={index} style={styles.cell}>
              {day === null ? null : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={formatFullDate(new Date(year, monthIndex, day), language)}
                  accessibilityState={{ selected, disabled }}
                  disabled={disabled}
                  onPress={() => pick(day)}
                  style={[
                    styles.day,
                    isToday && !selected && styles.dayToday,
                    selected && styles.daySelected,
                  ]}>
                  <Text
                    style={[
                      styles.dayText,
                      disabled && styles.dayTextDisabled,
                      selected && styles.dayTextSelected,
                    ]}>
                    {day}
                  </Text>
                </Pressable>
              )}
            </View>
          );
        })}
      </View>

      <View style={styles.footer}>
        <Text style={styles.hint}>
          {t('calendar.selected', { date: formatFullDate(value, language) })}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: todayDisabled }}
          disabled={todayDisabled}
          onPress={() => {
            if (todayDisabled) return;
            setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
            onSelect(atNoon(today));
          }}
          style={({ pressed }) => [
            styles.todayButton,
            todayDisabled && styles.todayButtonDisabled,
            pressed && !todayDisabled && styles.todayButtonPressed,
          ]}>
          <Text style={styles.todayLabel}>{t('date.today')}</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

const styles = StyleSheet.create({
  sheet: {
    gap: 10,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 2,
  },
  navButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: design.surface,
  },
  navButtonDisabled: {
    opacity: 0.4,
  },
  navText: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 18,
    lineHeight: 20,
  },
  monthLabel: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  weekdays: {
    flexDirection: 'row',
    marginTop: 2,
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    color: design.muted,
    fontFamily: fonts.medium,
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
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    overflow: 'hidden',
  },
  dayToday: {
    borderWidth: 1,
    borderColor: design.card,
  },
  daySelected: {
    backgroundColor: design.card,
  },
  dayText: {
    color: design.ink,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  dayTextDisabled: {
    color: design.inputBorder,
  },
  dayTextSelected: {
    color: design.surface,
    fontFamily: fonts.bold,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  hint: {
    flex: 1,
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  todayButton: {
    paddingHorizontal: 18,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: design.tile,
  },
  todayButtonDisabled: {
    opacity: 0.4,
  },
  todayButtonPressed: {
    opacity: 0.8,
  },
  todayLabel: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
});
