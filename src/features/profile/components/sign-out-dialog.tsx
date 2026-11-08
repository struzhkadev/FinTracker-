/**
 * Диалог подтверждения выхода из аккаунта — по макету.
 *
 * Отличается от общего `ConfirmDialog` раскладкой: слева розовая плитка с
 * иконкой выхода, справа вопрос, а кнопки стоят рядом пилюлями («Да, выйти» —
 * тёмно-синяя, «Нет, остаться» — белая с обводкой). Отдельный компонент, потому
 * что общий диалог центрирует текст и это здесь смотрелось бы иначе.
 */
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

import { SignOutIcon } from './sign-out-icon';

type SignOutDialogProps = {
  visible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function SignOutDialog({ visible, onConfirm, onCancel }: SignOutDialogProps) {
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
          <View style={styles.row}>
            <SignOutIcon size={46} />

            <Text style={styles.question}>{t('profile.signOut.question')}</Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={onConfirm}
              style={({ pressed }) => [styles.button, styles.confirm, pressed && styles.pressed]}>
              <Text style={styles.confirmLabel}>{t('profile.signOut.confirmAction')}</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={({ pressed }) => [styles.button, styles.cancel, pressed && styles.pressed]}>
              <Text style={styles.cancelLabel}>{t('profile.signOut.cancelAction')}</Text>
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
    padding: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    gap: 20,
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: design.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  question: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 15.5,
    lineHeight: 21,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    paddingHorizontal: 12,
  },
  confirm: {
    backgroundColor: design.card,
  },
  cancel: {
    backgroundColor: design.surface,
    borderWidth: 1,
    borderColor: design.border,
  },
  pressed: {
    opacity: 0.85,
  },
  confirmLabel: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 14.5,
  },
  cancelLabel: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 14.5,
  },
});
