import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { palette, radii, softShadow } from '@/theme/palette';

type ActionDialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  actions: readonly { key: string; label: string; onPress: () => void }[];
  onClose: () => void;
};

/**
 * Выбор из нескольких действий в оформлении приложения.
 *
 * Используется там, где системный `Alert` предлагал «диалог с вариантами»:
 * например, «что записать — расход или доход».
 */
export function ActionDialog({ visible, title, message, actions, onClose }: ActionDialogProps) {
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
    gap: 12,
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
  list: {
    gap: 8,
  },
  action: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    backgroundColor: palette.neutralSoft,
  },
  actionLabel: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '600',
  },
  cancel: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
  },
  cancelLabel: {
    color: palette.textMuted,
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.85,
  },
});
