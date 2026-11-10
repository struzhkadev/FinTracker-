import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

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
 * палитры. По макету текст и кнопки стоят по центру — так диалог читается
 * спокойнее и не выглядит прижатым к левому краю.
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
    gap: 8,
    paddingVertical: 26,
    paddingHorizontal: 22,
    borderRadius: 24,
    backgroundColor: design.surface,
    ...cardShadow,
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
