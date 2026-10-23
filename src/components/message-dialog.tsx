import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { palette, radii, softShadow } from '@/theme/palette';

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
 * и закрыть. Рисуется своими цветами, шрифтом и скруглением.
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
  button: {
    alignSelf: 'flex-end',
    minWidth: 108,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    paddingHorizontal: 16,
    borderRadius: radii.button,
    backgroundColor: palette.accent,
  },
  pressed: {
    opacity: 0.85,
  },
  buttonLabel: {
    color: palette.card,
    fontSize: 15,
    fontWeight: '600',
  },
});
