import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToastStore } from '@/store/toast-store';
import { design, radii, softShadow } from '@/theme/design';
import { fonts } from '@/theme/fonts';

const VISIBLE_MS = 2200;

export function AppToast() {
  const insets = useSafeAreaInsets();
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
          // Compare sequence ID so an earlier timer never dismisses a newer toast.
          if (finished && useToastStore.getState().seq === seq) hide();
        },
      );
    }, VISIBLE_MS);

    return () => clearTimeout(timer);
  }, [message, seq, opacity, hide]);

  if (!message) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom, 8) + 84, opacity }]}>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radii.card,
    backgroundColor: design.ink,
    alignItems: 'center',
    ...softShadow,
  },
  text: {
    color: design.surface,
    fontFamily: fonts.medium,
    fontSize: 14,
    textAlign: 'center',
  },
});
