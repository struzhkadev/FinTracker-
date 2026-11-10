/**
 * Карточка уведомлений в профиле.
 *
 * Один переключатель: либо напоминания приходят, либо нет. Разделы
 * (подписки, аналитика, баланс, цели) технически остались в профиле и хранят
 * прошлый выбор, но человеку не нужно разбираться в четырёх тумблерах — по
 * просьбе продукта здесь одна ручка «включить всё / выключить всё».
 */
import { Feather } from '@expo/vector-icons';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { allTopicsEnabled, type NotificationTopics } from '@/features/notifications/topics';
import { useTranslation } from '@/i18n';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type NotificationsCardProps = {
  topics: NotificationTopics;
  /** Идёт запрос разрешения системы или запись в профиль. */
  busy: boolean;
  /** Переключатель: включить или выключить все напоминания разом. */
  onToggleAll: (next: boolean) => void;
};

const TRACK_OFF = '#D7DEEC';

export function NotificationsCard({ topics, busy, onToggleAll }: NotificationsCardProps) {
  const { t } = useTranslation();
  const enabled = allTopicsEnabled(topics);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.badge}>
          <Feather name="bell" size={18} color={design.surface} />
        </View>
        <Text style={styles.title}>{t('profile.notifications.title')}</Text>
      </View>

      <Text style={styles.hint}>{t('profile.notifications.singleHint')}</Text>

      <View style={styles.row}>
        <Text style={styles.rowLabel}>{t('profile.notifications.enable')}</Text>

        <Switch
          accessibilityRole="switch"
          accessibilityLabel={t('profile.notifications.enable')}
          accessibilityState={{ checked: enabled, disabled: busy }}
          disabled={busy}
          value={enabled}
          onValueChange={onToggleAll}
          trackColor={{ false: TRACK_OFF, true: design.card }}
          thumbColor={design.surface}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: design.surface,
    borderRadius: 22,
    padding: 16,
    gap: 10,
    ...cardShadow,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  badge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.card,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
  hint: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 2,
  },
  rowLabel: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
});
