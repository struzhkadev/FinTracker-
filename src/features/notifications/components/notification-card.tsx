/**
 * Карточка уведомления с экрана «Уведомления».
 *
 * Цвет и иконка зависят от раздела, куда ведёт напоминание: напоминания о
 * подписках и аналитике — голубые, о балансе — красные (там речь о перерасходе),
 * о целях — зелёные. Так список читается по цвету, не вчитываясь в текст.
 */
import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import type { NotificationTarget } from '@/features/notifications/plan';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type Tone = {
  background: string;
  icon: 'bell' | 'bar-chart-2' | 'minus-circle' | 'target';
};

const TONES: Record<NotificationTarget, Tone> = {
  // Всё, что про списания и расходы — красное (как плитка «Расход»), остальное
  // нейтральное тёмно-синее, чтобы не спорить с акцентными карточками.
  '/subscriptions': { background: design.red, icon: 'bell' },
  '/analytics': { background: design.red, icon: 'bar-chart-2' },
  '/balance': { background: design.red, icon: 'minus-circle' },
  '/goals': { background: design.card, icon: 'target' },
};

type NotificationCardProps = {
  target: NotificationTarget;
  title: string;
  body: string;
};

export function NotificationCard({ target, title, body }: NotificationCardProps) {
  const tone = TONES[target];

  return (
    <View style={[styles.card, { backgroundColor: tone.background }]}>
      <View style={styles.iconCircle}>
        <Feather name={tone.icon} size={18} color={design.surface} />
      </View>

      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.body} numberOfLines={3}>
          {body}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.8,
    borderColor: design.surface,
  },
  text: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  body: {
    color: 'rgba(255,255,255,0.92)',
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 15,
  },
});
