import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';

import { formatMoney } from '@/lib/format';
import { useTranslation } from '@/i18n';
import { OfflineBadge } from '@/components/offline-badge';
import { palette, radii, cardShadow } from '@/theme/palette';

import { chargeHint, statusOf } from '../logic';
import type { Subscription, SubscriptionStatus } from '../types';
import { ChevronRightIcon } from './icons';
import { ServiceBadge } from './service-badge';

/**
 * Цвет полоски-статуса: зелёная — оплачена и дальше по графику, оранжевая —
 * списание в ближайшие дни, серая — отменена или на паузе, красная — период
 * закончился. Оттенки взяты из макета, а не из общих статусов темы.
 */
const STATUS_COLORS: Record<SubscriptionStatus, string> = {
  active: palette.stripeActive,
  soon: palette.stripeSoon,
  cancelled: palette.stripeIdle,
  expired: palette.stripeExpired,
};

/** Ширина открывающегося действия при свайпе. */
const ACTION_WIDTH = 132;
/** Размер плашки сервиса и шеврона: подобраны по макету. */
const BADGE = 52;

type SubscriptionCardProps = {
  subscription: Subscription;
  now: Date;
  currency: string;
  /**
   * Ключ «текущего вида списка» (категория). Когда он меняется, карточки
   * проигрывают анимацию появления заново — этого и требует макет.
   */
  appearKey: string;
  /** Порядковый номер в списке: задаёт небольшую задержку, чтобы шёл «каскад». */
  index: number;
  onPress: (subscription: Subscription) => void;
  onCancel: (subscription: Subscription) => void;
  /** Для уже отменённой подписки свайп удаляет её, а не отменяет повторно. */
  onDelete: (subscription: Subscription) => void;
  /**
   * Счётчик «закрой открытую карточку»: увеличивается, когда человек выбрал
   * «Оставить» в алерте. Пока алерт открыт, карточка остаётся выдвинутой.
   */
  resetKey: number;
  /** id подписки, которую надо убрать влево после подтверждения. */
  flyOutId: string | null;
  /** Анимация улёта закончилась — можно менять данные. */
  onFlyOutFinished: () => void;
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
      <Text style={styles.actionLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Карточка подписки из макета: полоска статуса, белая плашка с логотипом,
 * три строки текста (цена за период, название, когда спишутся деньги) и шеврон.
 *
 * Свайп влево открывает «Отменить»: на поверхности карточки лишних кнопок нет,
 * но действия должны оставаться в один жест. Свайпа вправо нет — подписка
 * продлевается сама, как списание с карты.
 */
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
  // Значения анимации создаём ленивым инициализатором useState, а не через
  // useRef(...).current: читать ref во время рендера запрещено (react-hooks/refs),
  // а useState гарантирует, что экземпляр создастся ровно один раз.
  const [scale] = useState(() => new Animated.Value(1));
  const [appear] = useState(() => new Animated.Value(0));
  /** Ссылка на свайп: после действия карточку нужно вернуть на место. */
  const swipeRef = useRef<Swipeable | null>(null);
  const { t, language } = useTranslation();

  // «Оставить» в алерте — карточка возвращается на место.
  useEffect(() => {
    if (resetKey === 0) return;
    swipeRef.current?.close();
  }, [resetKey]);

  // Подтвердили отмену/удаление — без анимации улёта: карточка просто исчезает
  // (отменённая появляется в списке заново, удалённая пропадает совсем).
  useEffect(() => {
    if (flyOutId !== subscription.id) return;
    swipeRef.current?.close();
    onFlyOutFinished();
  }, [flyOutId, onFlyOutFinished, subscription.id]);

  // Появление при смене фильтра: карточка выезжает на 10 точек вверх и
  // проявляется. Задержка по индексу даёт эффект последовательного списка.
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
  // Приоритет цвета: отменённая и приостановленная — серые (денег не будет),
  // истёкшая — красная, дальше по статусу.
  const stripColor =
    subscription.isCancelled || subscription.isPaused
      ? STATUS_COLORS.cancelled
      : STATUS_COLORS[status];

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
      leftThreshold={ACTION_WIDTH / 2}
      rightThreshold={ACTION_WIDTH / 2}
      overshootLeft={false}
      overshootRight={false}
      // Полный свайп сразу спрашивает подтверждение: одно движение — один
      // диалог. OnOpen, а не WillOpen: тот срабатывает на половине порога и
      // диалог выскакивал при лёгком касании.
      onSwipeableOpen={(direction) => {
        if (direction === 'right') {
          if (subscription.isCancelled) {
            onDelete(subscription);
          } else {
            onCancel(subscription);
          }
        }
        // Карточку НЕ закрываем: она остаётся выдвинутой под алертом и уезжает
        // только после выбора («Оставить» — назад, «Отменить» — влево).
      }}
      renderRightActions={() => (
        <SwipeAction
          label={
            subscription.isCancelled
              ? t('subscriptions.swipeDelete')
              : t('subscriptions.swipeCancel')
          }
          color={palette.danger}
          side="right"
          onPress={() => {
            if (subscription.isCancelled) {
              onDelete(subscription);
            } else {
              onCancel(subscription);
            }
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

          <ChevronRightIcon size={20} color={palette.ink} />
        </Pressable>
      </Animated.View>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
    borderRadius: radii.card,
    backgroundColor: palette.card,
    ...cardShadow,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: radii.card,
    backgroundColor: palette.card,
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
    color: palette.ink,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  priceMuted: {
    color: palette.inkMuted,
  },
  period: {
    color: palette.inkMuted,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
  },
  name: {
    marginTop: 1,
    color: palette.ink,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  hint: {
    marginTop: 8,
    color: palette.inkMuted,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '500',
  },
  action: {
    width: ACTION_WIDTH,
    // Та же высота, что у карточки: у обёртки снизу отступ 16, и без него
    // красная плашка вылезает за карточку и выглядит перекошенной.
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.card,
  },
  actionLeft: {
    marginRight: 0,
  },
  actionRight: {
    marginLeft: 0,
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
