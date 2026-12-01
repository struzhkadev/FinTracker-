import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DialogShell } from '@/components/dialog-shell';
import { useTranslation } from '@/i18n';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type ActionDialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  actions: readonly { key: string; label: string; onPress: () => void }[];
  onClose: () => void;
};

export function ActionDialog({ visible, title, message, actions, onClose }: ActionDialogProps) {
  const { t } = useTranslation();

  return (
    <DialogShell visible={visible} onClose={onClose}>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}

      <View style={styles.list}>
        {actions.map((action) => (
          <Pressable
            key={action.key}
            accessibilityRole="button"
            onPress={() => {
              onClose();
              action.onPress();
            }}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
            <Text style={styles.actionLabel}>{action.label}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onClose}
        style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
        <Text style={styles.cancelLabel}>{t('common.cancel')}</Text>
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
    fontSize: 14,
    lineHeight: 20,
  },
  list: {
    gap: 8,
    marginTop: 2,
  },
  action: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: design.tile,
  },
  actionLabel: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  cancel: {
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: design.border,
    backgroundColor: design.surface,
  },
  cancelLabel: {
    color: design.muted,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  pressed: {
    opacity: 0.85,
  },
});
