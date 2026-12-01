import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DialogShell } from '@/components/dialog-shell';
import { useTranslation } from '@/i18n';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation();

  return (
    <DialogShell visible={visible} onClose={onCancel} cardStyle={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={onCancel}
          style={({ pressed }) => [styles.button, styles.cancel, pressed && styles.pressed]}>
          <Text style={styles.cancelLabel}>{cancelLabel ?? t('common.cancel')}</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={onConfirm}
          style={({ pressed }) => [
            styles.button,
            destructive ? styles.destructive : styles.confirm,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.confirmLabel}>{confirmLabel}</Text>
        </Pressable>
      </View>
    </DialogShell>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    paddingVertical: 26,
    paddingHorizontal: 22,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 18,
    textAlign: 'center',
  },
  message: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 14,
  },
  button: {
    minWidth: 116,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    paddingHorizontal: 18,
  },
  cancel: {
    backgroundColor: design.tile,
  },
  confirm: {
    backgroundColor: design.card,
  },
  destructive: {
    backgroundColor: design.red,
  },
  pressed: {
    opacity: 0.85,
  },
  cancelLabel: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  confirmLabel: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
});
