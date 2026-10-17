import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';

import { formatMoney } from '@/lib/format';

import { CATEGORY_LABELS, cardLabels, remainingShare, statusOf } from '../logic';
import { palette, radii, softShadow } from '../palette';
import type { Subscription, SubscriptionStatus } from '../types';
import { CalendarOutlineIcon, ChevronRightIcon } from './icons';
import { ServiceBadge } from './service-badge';

/** Цвет полоски-статуса: зелёная — активна, жёлтая — скоро списание, серая — отменена. */
const STATUS_COLORS: Record<SubscriptionStatus, string> = {
  active: palette.success,
  soon: palette.warning,
  cancelled: palette.textMuted,
  expired: palette.danger,
};

/** Ширина открывающегося действия при свайпе. */
const ACTION_WIDTH = 124;

type SubscriptionCardProps = {
  subscription: Subscription;
  now: Date;
  currency: string;
  /**
   * Ключ «текущего вида списка» (категория + сортировка). Когда он меняется,
   * карточки проигрывают анимацию появления заново — этого и требует макет.
   */
  appearKey: string;
  /** Порядковый номер в списке: задаёт небольшую задержку, чтобы шёл «каскад». */
  index: number;
  onPress: (subscription: Subscription) => void;
  onCancel: (subscription: Subscription) => void;
  onChangeDate: (subscription: Subscription) => void;
  /** Свайп вправо — «я оплатил ещё один период». */
  onRenew: (subscription: Subscription) => void;
};

/** Действие, которое открывается свайпом. */
function SwipeAction({
  label,
  color,
  side,
  onPress,
}: {
  label: string;
  color: string;
  side: 'left' | 'right';
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        side === 'left' ? styles.actionLeft : styles.actionRight,
        { backgroundColor: color },
        pressed && styles.actionPressed,
      ]}>
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

/**
 * Карточка подписки.
 *
 * Свайп влево открывает «Отменить», свайп вправо — «Продлить» и «Дата». Свайп
 * выбран вместо кнопок на карточке: макет требует, чтобы на поверхности карточки
 * не было лишних элементов, а действия оставались доступны в один жест.
 */
export function SubscriptionCard({
  subscription,
  now,
  currency,
  appearKey,
  index,
  onPress,
  onCancel,
  onChangeDate,
  onRenew,
}: SubscriptionCardProps) {
  // Значения анимации создаём ленивым инициализатором useState, а не через
  // useRef(...).current: читать ref во время рендера запрещено (react-hooks/refs),
  // а useState гарантирует, что экземпляр создастся ровно один раз.
  const [scale] = useState(() => new Animated.Value(1));
  const [appear] = useState(() => new Animated.Value(0));
  /** Ссылка на свайп: после действия карточку нужно вернуть на место. */
  const swipeRef = useRef<Swipeable | null>(null);

  // Появление при смене фильтра или сортировки: карточка выезжает на 10 точек
  // вверх и проявляется. Задержка по индексу даёт эффект последовательного списка.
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
  // Приоритет цвета: отменённая — серая, пробный период — синяя (денег ещё нет),
  // дальше по статусу: скоро списание — жёлтая, иначе зелёная.
  const stripColor = subscription.isCancelled
    ? STATUS_COLORS.cancelled
    : status === 'expired'
      ? STATUS_COLORS.expired
      : subscription.isPaused
        ? palette.textMuted
        : subscription.isTrial
          ? palette.accent
          : STATUS_COLORS[status];

  const share = remainingShare(subscription, now);
  const labels = cardLabels(subscription, now);
  const isMuted = subscription.isCancelled || subscription.isPaused;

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
      leftThreshold={ACTION_WIDTH / 2}
      rightThreshold={ACTION_WIDTH / 2}
      overshootLeft={false}
      overshootRight={false}
      // Один жест — одно действие: свайп вправо продлевает, влево отменяет.
      // Кнопки остаются подсказкой, но нажимать их не нужно, а карточка сразу
      // возвращается на место.
      //
      // `direction` у Swipeable называет сторону открывшихся действий, а не
      // направление пальца: 'right' — открылись правые («Отменить»).
      onSwipeableWillOpen={(direction) => {
        if (direction === 'right') onCancel(subscription);
        else onRenew(subscription);

        swipeRef.current?.close();
      }}
      renderLeftActions={() => (
        <SwipeAction
          label="Продлить"
          color={palette.success}
          side="left"
          onPress={() => {
            onRenew(subscription);
            swipeRef.current?.close();
          }}
        />
      )}
      renderRightActions={() => (
        <SwipeAction
          label="Отменить"
          color={palette.danger}
          side="right"
          onPress={() => {
            onCancel(subscription);
            swipeRef.current?.close();
          }}
        />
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
          accessibilityLabel={`${subscription.name}, ${labels.primary}`}
          onPress={() => onPress(subscription)}
          onPressIn={pressIn}
          onPressOut={pressOut}
          style={styles.card}>
          <View style={[styles.strip, { backgroundColor: stripColor }]} />

          <ServiceBadge subscription={subscription} size={54} />

          <View style={styles.content}>
            <View style={styles.topRow}>
              <View style={styles.titleBlock}>
                <Text style={styles.name} numberOfLines={1}>
                  {subscription.name}
                </Text>
                <Text style={styles.category} numberOfLines={1}>
                  {CATEGORY_LABELS[subscription.category]}
                  {subscription.isPaused ? ' · Пауза' : ''}
                </Text>
              </View>

              {subscription.isTrial ? (
                <View style={styles.trialChip}>
                  <Text style={styles.trialChipText}>Trial</Text>
                </View>
              ) : null}

              <View style={styles.priceBlock}>
                <Text style={[styles.price, isMuted && styles.priceMuted]} numberOfLines={1}>
                  {formatMoney(subscription.isTrial ? 0 : subscription.price, currency)}
                </Text>
                {subscription.isTrial ? null : (
                  <Text style={styles.period}>
                    {subscription.period === 'month' ? '/ мес' : '/ год'}
                  </Text>
                )}
              </View>

              <ChevronRightIcon size={20} color={palette.textMuted} />
            </View>

            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${Math.round(share * 100)}%`, backgroundColor: stripColor },
                ]}
              />
            </View>

            <View style={styles.bottomRow}>
              <CalendarOutlineIcon size={14} color={palette.textMuted} />
              <Text style={styles.dateLabel} numberOfLines={1}>
                {labels.primary}
              </Text>
              {labels.secondary ? (
                <Text style={styles.dateValue} numberOfLines={1}>
                  {labels.secondary}
                </Text>
              ) : null}
            </View>
          </View>
        </Pressable>
      </Animated.View>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 10,
    borderRadius: radii.card,
    backgroundColor: palette.card,
    ...softShadow,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radii.card,
    backgroundColor: palette.card,
    paddingVertical: 14,
    paddingLeft: 18,
    paddingRight: 12,
  },
  strip: {
    position: 'absolute',
    left: 0,
    top: 16,
    bottom: 16,
    width: 5,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
  },
  content: {
    flex: 1,
    gap: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '700',
  },
  category: {
    color: palette.textMuted,
    fontSize: 12,
  },
  trialChip: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radii.chip,
    backgroundColor: palette.accentSoft,
  },
  trialChipText: {
    color: palette.accent,
    fontSize: 12,
    fontWeight: '600',
  },
  priceBlock: {
    alignItems: 'flex-end',
    gap: 1,
  },
  price: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '700',
  },
  priceMuted: {
    color: palette.textMuted,
  },
  period: {
    color: palette.textMuted,
    fontSize: 11,
  },
  track: {
    height: 4,
    marginTop: 10,
    marginBottom: 8,
    borderRadius: 2,
    backgroundColor: palette.neutralSoft,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    borderRadius: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateLabel: {
    flexShrink: 1,
    color: palette.textMuted,
    fontSize: 11,
  },
  dateValue: {
    marginLeft: 'auto',
    color: palette.textMuted,
    fontSize: 11,
  },
  action: {
    width: ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.card,
  },
  leftActions: {
    flexDirection: 'row',
  },
  actionLeft: {
    marginRight: 8,
  },
  actionRight: {
    marginLeft: 8,
  },
  actionPressed: {
    opacity: 0.85,
  },
  actionLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
});
