import { Image, StyleSheet, Text, View } from 'react-native';

import { findCatalogService } from '../service-catalog';
import { radii } from '../palette';
import type { Subscription } from '../types';

type ServiceBadgeProps = {
  subscription: Pick<Subscription, 'serviceKey' | 'name' | 'color' | 'badge'>;
  size?: number;
};

/**
 * Плашка сервиса: цветной квадрат со скруглением и белый знак внутри.
 *
 * Знак берётся из каталога по `serviceKey`. Если у сервиса иконки нет
 * (подписка добавлена вручную), рисуем первую букву названия — так список
 * остаётся читаемым и не требует картинки для каждого сервиса.
 */
export function ServiceBadge({ subscription, size = 54 }: ServiceBadgeProps) {
  const service = findCatalogService(subscription.serviceKey);

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.3),
          backgroundColor: subscription.color,
        },
      ]}>
      {service?.glyph ? (
        <Image
          source={service.glyph}
          resizeMode="contain"
          style={{ width: size * 0.56, height: size * 0.56 }}
        />
      ) : (
        <Text style={[styles.letter, { fontSize: Math.round(size * 0.4) }]}>
          {subscription.badge}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.icon,
  },
  letter: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
