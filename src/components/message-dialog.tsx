import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type MessageDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  onClose: () => void;
};

/**
 * Сообщение в оформлении приложения: ошибка или справка с одной кнопкой.
 *
 * Заменяет системный `Alert.alert` там, где спрашивать нечего — только прочитать
 * и закрыть. Стиль тот же, что у диалогов подтверждения: белая карточка по
 * центру, тёмно-синий текст и синяя кнопка.
 */
export function MessageDialog({ visible, title, message, onClose }: MessageDialogProps) {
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
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
            <Text style={styles.buttonLabel}>{t('common.gotIt')}</Text>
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
    fontSize: 14,
    lineHeight: 20,
  },
  button: {
    alignSelf: 'stretch',
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    borderRadius: 14,
    backgroundColor: design.card,
  },
  pressed: {
    opacity: 0.85,
  },
  buttonLabel: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
});
