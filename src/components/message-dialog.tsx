import { Pressable, StyleSheet, Text } from 'react-native';

import { DialogShell } from '@/components/dialog-shell';
import { useTranslation } from '@/i18n';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type MessageDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  onClose: () => void;
};

export function MessageDialog({ visible, title, message, onClose }: MessageDialogProps) {
  const { t } = useTranslation();

  return (
    <DialogShell visible={visible} onClose={onClose}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>

      <Pressable
        accessibilityRole="button"
        onPress={onClose}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Text style={styles.buttonLabel}>{t('common.gotIt')}</Text>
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
