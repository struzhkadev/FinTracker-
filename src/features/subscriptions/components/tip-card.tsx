import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/i18n';

import { palette, radii } from '../palette';
import { BulbIcon, ChevronRightIcon } from './icons';

type TipCardProps = {
  /** Текст приходит готовым из buildTip(): он собран по реальным данным списка. */
  text: string;
  onLearnMore: () => void;
};

/** Блок совета: лампочка, короткий текст и переход к справке. */
export function TipCard({ text, onLearnMore }: TipCardProps) {
  const { t } = useTranslation();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onLearnMore}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.icon}>
        <BulbIcon size={22} />
      </View>

      <View style={styles.body}>
        <Text style={styles.title}>{t('subscriptions.tip.title')}</Text>
        <Text style={styles.text}>{text}</Text>
      </View>

      <ChevronRightIcon size={22} color={palette.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: radii.card,
    backgroundColor: palette.accentSoft,
  },
  icon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.accentSofter,
  },
  body: {
    flex: 1,
    gap: 6,
  },
  title: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '700',
  },
  text: {
    color: palette.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.85,
  },
});
