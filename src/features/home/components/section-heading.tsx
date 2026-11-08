/**
 * Заголовок раздела на Главной: название слева, необязательная ссылка справа.
 *
 * Разделов три («Ближайшие платежи», «Напоминания», «Последние цели»), и все они
 * устроены одинаково, поэтому заголовок вынесен в один компонент: так отступы и
 * размеры шрифта не разъезжаются от блока к блоку.
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type SectionHeadingProps = {
  title: string;
  /** Подпись ссылки справа. Без неё заголовок стоит один. */
  actionLabel?: string;
  onAction?: () => void;
};

export function SectionHeading({ title, actionLabel, onAction }: SectionHeadingProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          hitSlop={10}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
          <Text style={styles.actionLabel}>{actionLabel}</Text>
          <Feather name="chevron-right" size={15} color={design.card} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flexShrink: 1,
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
  },
  actionLabel: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  pressed: {
    opacity: 0.65,
  },
});
