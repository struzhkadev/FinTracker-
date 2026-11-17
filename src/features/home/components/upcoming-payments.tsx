/**
 * Список «Ближайшие платежи» с макета Главной.
 *
 * Одна белая карточка, внутри — строки через тонкие разделители: цветная точка,
 * название и сумма справа. Точка берёт цвет подписки (`color`), поэтому список
 * читается быстрее, чем по тексту, а сами строки открывают раздел подписок.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { OfflineBadge } from '@/components/offline-badge';
import type { Language } from '@/i18n/types';
import { formatMoney } from '@/lib/format';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

export type UpcomingPayment = {
  id: string;
  name: string;
  amount: number;
  color: string;
};

type UpcomingPaymentsProps = {
  items: UpcomingPayment[];
  currency: string;
  language: Language;
  onPress: () => void;
};

export function UpcomingPayments({ items, currency, language, onPress }: UpcomingPaymentsProps) {
  return (
    <View style={styles.card}>
      {items.map((item, index) => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          accessibilityLabel={`${item.name}, ${formatMoney(item.amount, currency, language)}`}
          onPress={onPress}
          style={({ pressed }) => [
            styles.row,
            index > 0 && styles.rowDivided,
            pressed && styles.pressed,
          ]}>
          <View style={[styles.dot, { backgroundColor: item.color }]} />

          <Text style={styles.name} numberOfLines={1}>
            {item.name}
            <OfflineBadge />
          </Text>

          <Text style={styles.amount} numberOfLines={1}>
            {formatMoney(item.amount, currency, language)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    backgroundColor: design.surface,
    ...cardShadow,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
    minHeight: 36,
  },
  rowDivided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: design.border,
  },
  pressed: {
    opacity: 0.7,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  name: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  amount: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
});
