/**
 * Диалог «Уведомления» из профиля.
 *
 * В профиле это обычный блок со стрелкой, как остальные; по нажатию открывается
 * такой же по стилю диалог, как подтверждения: белая карточка по центру,
 * заголовок, описание и переключатель. Отдельных разделов нет — одна ручка.
 */
import { Feather } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type NotificationsDialogProps = {
  visible: boolean;
  /** Напоминания включены: единственный флаг, разделов нет. */
  enabled: boolean;
  /** Идёт запрос разрешения системы или запись в профиль. */
  busy: boolean;
  onToggle: (next: boolean) => void;
  onClose: () => void;
};

const TRACK_OFF = '#D7DEEC';

export function NotificationsDialog({
  visible,
  enabled,
  busy,
  onToggle,
  onClose,
}: NotificationsDialogProps) {
  const { t } = useTranslation();

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
        />

        <View style={styles.card}>
          <Text style={styles.title}>{t('profile.notifications.title')}</Text>
          <Text style={styles.message}>{t('profile.notifications.singleHint')}</Text>

          <View style={styles.row}>
            <Text style={styles.rowLabel}>{t('profile.notifications.enable')}</Text>

            <Switch
              accessibilityRole="switch"
              accessibilityLabel={t('profile.notifications.enable')}
              accessibilityState={{ checked: enabled, disabled: busy }}
              disabled={busy}
              value={enabled}
              onValueChange={onToggle}
              trackColor={{ false: TRACK_OFF, true: design.card }}
              thumbColor={design.surface}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [styles.done, pressed && styles.pressed]}>
            <Feather name="check" size={16} color={design.card} />
            <Text style={styles.doneLabel}>{t('common.done')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    gap: 10,
    padding: 20,
    borderRadius: 24,
    backgroundColor: design.surface,
    ...cardShadow,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  message: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: design.tile,
  },
  rowLabel: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 48,
    borderRadius: 14,
    backgroundColor: design.tile,
  },
  pressed: {
    opacity: 0.85,
  },
  doneLabel: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
});
