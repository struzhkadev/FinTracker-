import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';

import { OfflineBadge } from '@/components/offline-badge';
import { useTranslation } from '@/i18n';
import { formatMoney } from '@/lib/format';
import { cardShadow, design, radii } from '@/theme/design';
import { fonts } from '@/theme/fonts';

import { chargeHint, statusOf } from '../logic';
import type { Subscription, SubscriptionStatus } from '../types';
import { ChevronRightIcon } from './icons';
import { ServiceBadge } from './service-badge';

const STATUS_COLORS: Record<SubscriptionStatus, string> = {
  active: design.green,
  soon: design.warning,
  paused: design.stripeIdle,
  cancelled: design.stripeIdle,
  expired: design.red,
};

const ACTION_WIDTH = 132;
const BADGE = 52;

type SubscriptionCardProps = {
  subscription: Subscription;
  now: Date;
  currency: string;
  appearKey: string;
  index: number;
  onPress: (subscription: Subscription) => void;
  onCancel: (subscription: Subscription) => void;
  onDelete: (subscription: Subscription) => void;
  resetKey: number;
  flyOutId: string | null;
  onFlyOutFinished: () => void;
};

export function SubscriptionCard({
  subscription,
  now,
  currency,
  appearKey,
  index,
  onPress,
  onCancel,
  onDelete,
  resetKey,
  flyOutId,
  onFlyOutFinished,
}: SubscriptionCardProps) {
  const [scale] = useState(() => new Animated.Value(1));
  const [appear] = useState(() => new Animated.Value(0));
  const swipeRef = useRef<Swipeable | null>(null);
  const { t, language } = useTranslation();

  useEffect(() => {
    if (resetKey === 0) return;
    swipeRef.current?.close();
  }, [resetKey]);

  useEffect(() => {
    if (flyOutId !== subscription.id) return;
    swipeRef.current?.close();
    onFlyOutFinished();
  }, [flyOutId, onFlyOutFinished, subscription.id]);

  useEffect(() => {
    appear.setValue(0);
    const animation = Animated.timing(appear, {
      toValue: 1,
      duration: 220,
      delay: Math.min(index, 8) * 35,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [appear, appearKey, index]);

  const status = statusOf(subscription, now);
  const stripColor = STATUS_COLORS[status];

  const hint = chargeHint(subscription, now, language);
  const isMuted = subscription.isCancelled || subscription.isPaused;
  const periodLabel =
    subscription.period === 'month'
      ? t('subscriptions.perMonth')
      : t('subscriptions.perYear');

  function pressIn() {
    Animated.spring(scale, { toValue: 0.98, useNativeDriver: true, speed: 50, bounciness: 0 }).start();
  }

  function pressOut() {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 50, bounciness: 0 }).start();
  }

  return (
    <Swipeable
      ref={swipeRef}
      friction={2}
      rightThreshold={ACTION_WIDTH / 2}
      overshootRight={false}
      onSwipeableOpen={(direction) => {
        if (direction === 'right') {
          if (subscription.isCancelled) {
            onDelete(subscription);
          } else {
            onCancel(subscription);
          }
        }
      }}
      renderRightActions={() => (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (subscription.isCancelled) {
              onDelete(subscription);
            } else {
              onCancel(subscription);
            }
          }}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: design.red },
            pressed && styles.actionPressed,
          ]}>
          <Text style={styles.actionLabel} numberOfLines={1}>
            {subscription.isCancelled
              ? t('subscriptions.swipeDelete')
              : t('subscriptions.swipeCancel')}
          </Text>
        </Pressable>
      )}>
      <Animated.View
        style={[
          styles.wrapper,
          {
            opacity: appear,
            transform: [
              { translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
              { scale },
            ],
          },
        ]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${subscription.name}, ${hint}`}
          onPress={() => onPress(subscription)}
          onPressIn={pressIn}
          onPressOut={pressOut}
          style={styles.card}>
          <View style={[styles.strip, { backgroundColor: stripColor }]} />

          <ServiceBadge subscription={subscription} size={BADGE} />

          <View style={styles.content}>
            <View style={styles.priceRow}>
              <Text style={[styles.price, isMuted && styles.priceMuted]} numberOfLines={1}>
                {formatMoney(subscription.price, currency, language)}
              </Text>
              <Text style={styles.period}>{periodLabel}</Text>
            </View>

            <Text style={styles.name} numberOfLines={1}>
              {subscription.name}
              <OfflineBadge />
            </Text>

            <Text style={styles.hint} numberOfLines={1}>
              {hint}
            </Text>
          </View>

          <ChevronRightIcon size={20} color={design.ink} />
        </Pressable>
      </Animated.View>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
    borderRadius: radii.card,
    backgroundColor: design.surface,
    ...cardShadow,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: radii.card,
    backgroundColor: design.surface,
    paddingVertical: 12,
    paddingLeft: 18,
    paddingRight: 6,
  },
  strip: {
    position: 'absolute',
    left: 0,
    top: 15,
    bottom: 15,
    width: 4,
    borderRadius: 2,
  },
  content: {
    flex: 1,
    gap: 0,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  price: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 19,
    letterSpacing: -0.2,
  },
  priceMuted: {
    color: design.muted,
  },
  period: {
    color: design.muted,
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 15,
  },
  name: {
    marginTop: 1,
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 19,
    letterSpacing: -0.2,
  },
  hint: {
    marginTop: 8,
    color: design.muted,
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 16,
  },
  action: {
    width: ACTION_WIDTH,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.card,
  },
  actionPressed: {
    opacity: 0.85,
  },
  actionLabel: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
});
