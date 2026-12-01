import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { DialogShell } from '@/components/dialog-shell';
import { useTranslation } from '@/i18n';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type NotificationsDialogProps = {
  visible: boolean;
  enabled: boolean;
  busy: boolean;
  onToggle: (next: boolean) => void;
  onClose: () => void;
};

export function NotificationsDialog({
  visible,
  enabled,
  busy,
  onToggle,
  onClose,
}: NotificationsDialogProps) {
  const { t } = useTranslation();

  return (
    <DialogShell visible={visible} onClose={onClose}>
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
          trackColor={{ false: design.trackOff, true: design.card }}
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
    </DialogShell>
  );
}

const styles = StyleSheet.create({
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
