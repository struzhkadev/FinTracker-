import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';

import { palette, radii, softShadow } from '@/theme/palette';
import { fonts } from '@/theme/fonts';

import { useToastStore } from '@/store/toast-store';

/** Сколько тост висит на экране. */
const VISIBLE_MS = 2200;

/**
 * Всплывающее подтверждение внизу экрана.
 *
 * Живёт в layout группы `(app)`, поэтому его видно с любого экрана, включая
 * формы: после сохранения форма закрывается, а тост ещё показывает, что именно
 * записалось. Нажатий не требует — исчезает сам.
 */
export function AppToast() {
  const message = useToastStore((state) => state.message);
  const seq = useToastStore((state) => state.seq);
  const hide = useToastStore((state) => state.hide);

  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!message) return;

    opacity.setValue(0);
    Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }).start();

    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(
        ({ finished }) => {
          // Тост могли заменить новым: тогда старый таймер не должен гасить новый.
          if (finished && useToastStore.getState().seq === seq) hide();
        },
      );
    }, VISIBLE_MS);

    return () => clearTimeout(timer);
  }, [message, seq, opacity, hide]);

  if (!message) return null;

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { opacity }]}>
      <Text style={styles.text} numberOfLines={2}>
        {message}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    // Над нижней панелью вкладок, чтобы не перекрывать её.
    bottom: 96,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radii.button,
    backgroundColor: palette.text,
    ...softShadow,
  },
  text: {
    color: palette.card,
    fontFamily: fonts.semibold,
    fontSize: 14,
    textAlign: 'center',
  },
});
