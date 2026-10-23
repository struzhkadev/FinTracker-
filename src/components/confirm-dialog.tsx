import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { palette, radii, softShadow } from '@/theme/palette';

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Необратимое действие — подтверждение красным. */
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * Диалог подтверждения в оформлении приложения.
 *
 * Заменяет системный `Alert.alert`: тот рисовался системой и выбивался из
 * палитры приложения. Здесь та же роль, но своим шрифтом, цветами и скруглением.
 */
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
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onCancel}
        />

        <View style={styles.card}>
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
    borderRadius: radii.card,
    backgroundColor: palette.card,
    ...softShadow,
  },
  title: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '700',
  },
  message: {
    color: palette.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  button: {
    minWidth: 108,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    paddingHorizontal: 16,
  },
  cancel: {
    backgroundColor: palette.neutralSoft,
  },
  confirm: {
    backgroundColor: palette.accent,
  },
  destructive: {
    backgroundColor: palette.danger,
  },
  pressed: {
    opacity: 0.85,
  },
  cancelLabel: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '600',
  },
  confirmLabel: {
    color: palette.card,
    fontSize: 15,
    fontWeight: '600',
  },
});
