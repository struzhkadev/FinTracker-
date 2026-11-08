/**
 * Карточка «Настройка оповещения» с макета профиля.
 *
 * Заголовок с колокольчиком, ниже — светлая панель с четырьмя разделами
 * (подписки, аналитика, баланс, цели) и общим переключателем.
 *
 * Разделы выбираются по отдельности и работают всегда: общий переключатель
 * ничего не блокирует — он лишь включает или выключает все четыре разом и
 * показывает, выбрано ли всё. Иначе человеку пришлось бы включать «всё» и потом
 * отключать лишнее.
 *
 * Разделы не декоративные: планировщик отбрасывает напоминания тех разделов,
 * что выключены (см. `features/notifications/topics.ts`).
 */
import { Feather } from '@expo/vector-icons';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import {
  allTopicsEnabled,
  type NotificationTopic,
  type NotificationTopics,
} from '@/features/notifications/topics';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type NotificationsCardProps = {
  topics: NotificationTopics;
  /** Идёт запрос разрешения системы или запись в профиль. */
  busy: boolean;
  onToggleTopic: (topic: NotificationTopic, next: boolean) => void;
  /** Общий переключатель: включить или выключить все разделы разом. */
  onToggleAll: (next: boolean) => void;
};

const TOPIC_ROWS: {
  topic: NotificationTopic;
  labelKey:
    | 'profile.notifications.subscriptions'
    | 'profile.notifications.analytics'
    | 'profile.notifications.balance'
    | 'profile.notifications.goals';
  icon: 'calendar' | 'bar-chart-2' | 'credit-card' | 'target';
}[] = [
  { topic: 'subscriptions', labelKey: 'profile.notifications.subscriptions', icon: 'calendar' },
  { topic: 'analytics', labelKey: 'profile.notifications.analytics', icon: 'bar-chart-2' },
  { topic: 'balance', labelKey: 'profile.notifications.balance', icon: 'credit-card' },
  { topic: 'goals', labelKey: 'profile.notifications.goals', icon: 'target' },
];

const TRACK_OFF = '#D7DEEC';

export function NotificationsCard({
  topics,
  busy,
  onToggleTopic,
  onToggleAll,
}: NotificationsCardProps) {
  const { t } = useTranslation();
  const allOn = allTopicsEnabled(topics);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerTile}>
          <Feather name="bell" size={24} color={design.card} />
        </View>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {t('profile.notifications.title')}
        </Text>
      </View>

      <View style={styles.panel}>
        {TOPIC_ROWS.map((row) => (
          <View key={row.topic} style={styles.row}>
            <View style={styles.rowTile}>
              <Feather name={row.icon} size={15} color={design.card} />
            </View>

            <Text style={styles.rowLabel} numberOfLines={1}>
              {t(row.labelKey)}
            </Text>

            <Switch
              value={topics[row.topic]}
              disabled={busy}
              onValueChange={(next) => onToggleTopic(row.topic, next)}
              trackColor={{ false: TRACK_OFF, true: design.card }}
              thumbColor="#FFFFFF"
              ios_backgroundColor={TRACK_OFF}
            />
          </View>
        ))}

        <View style={[styles.row, styles.rowLast]}>
          <View style={styles.rowTile}>
            <Feather name="bell" size={15} color={design.card} />
          </View>

          <Text style={styles.rowLabel} numberOfLines={2}>
            {t('profile.notifications.all')}
          </Text>

          <Switch
            value={allOn}
            disabled={busy}
            onValueChange={onToggleAll}
            trackColor={{ false: TRACK_OFF, true: design.card }}
            thumbColor="#FFFFFF"
            ios_backgroundColor={TRACK_OFF}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 12,
    gap: 12,
    borderRadius: 20,
    backgroundColor: design.surface,
    shadowColor: design.card,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 2,
  },
  headerTile: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.surface,
    shadowColor: design.card,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  headerTitle: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 15.5,
  },
  panel: {
    borderRadius: 16,
    backgroundColor: '#ECF3FE',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: design.surface,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowTile: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.surface,
  },
  rowLabel: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
});
