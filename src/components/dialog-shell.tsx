import type { PropsWithChildren } from 'react';
import { Modal, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTranslation } from '@/i18n';
import { cardShadow, design } from '@/theme/design';

type DialogShellProps = PropsWithChildren<{
  visible: boolean;
  onClose: () => void;
  cardStyle?: StyleProp<ViewStyle>;
}>;

export function DialogShell({ visible, onClose, cardStyle, children }: DialogShellProps) {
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

        <View style={[styles.card, cardStyle]}>{children}</View>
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
    backgroundColor: design.backdrop,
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
});
