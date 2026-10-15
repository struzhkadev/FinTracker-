import type { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { palette, radii, softShadow } from '@/theme/palette';

type SectionCardProps = PropsWithChildren<{
  title: string;
  /** Подпись справа от заголовка: сумма, период, пояснение. */
  hint?: string;
  /** Управляющий элемент вместо подписи — например, перелистывание месяца. */
  action?: ReactNode;
}>;

/** Карточка раздела отчёта: заголовок и содержимое на белой подложке. */
export function SectionCard({ title, hint, action, children }: SectionCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {action ?? (hint ? <Text style={styles.hint}>{hint}</Text> : null)}
      </View>
      {children}
    </View>
  );
}

/** Заглушка внутри карточки: объясняет, почему отчёт пока пустой. */
export function EmptyHint({ children }: PropsWithChildren) {
  return <Text style={styles.empty}>{children}</Text>;
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
    borderRadius: radii.card,
    backgroundColor: palette.card,
    ...softShadow,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flexShrink: 1,
    color: palette.text,
    fontSize: 16,
    fontWeight: '600',
  },
  hint: {
    color: palette.textMuted,
    fontSize: 13,
  },
  empty: {
    color: palette.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
});
