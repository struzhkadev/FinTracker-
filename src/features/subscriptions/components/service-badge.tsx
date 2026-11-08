import { Image, StyleSheet, Text, View } from 'react-native';

import { palette, tileShadow } from '@/theme/palette';

import { findCatalogService } from '../service-catalog';
import type { Subscription } from '../types';

type ServiceBadgeProps = {
  subscription: Pick<Subscription, 'serviceKey' | 'name' | 'color' | 'badge'>;
  size?: number;
};

/**
 * Плашка сервиса из макета: белый квадрат с мягкой тенью, внутри — цветной знак.
 *
 * Раньше плашка была залита цветом сервиса, а знак лежал белым. В макете
 * наоборот: фон всегда белый (он же цвет карточки, поэтому плашка читается
 * только тенью), а цвет несёт сам знак. Цвет знака берётся из каталога
 * (`mark`): Spotify — зелёный диск с белыми волнами, ChatGPT — чёрный контур.
 *
 * Для подписки, добавленной вручную, знака нет — рисуем первую букву названия
 * цветом её плашки: список остаётся читаемым без картинки на каждый сервис.
 */
export function ServiceBadge({ subscription, size = 52 }: ServiceBadgeProps) {
  const service = findCatalogService(subscription.serviceKey);
  const logo = Math.round(size * 0.64);

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.27),
        },
      ]}>
      {service?.glyph ? (
        service.mark.disc ? (
          <View
            style={{
              width: logo,
              height: logo,
              borderRadius: logo / 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: service.mark.disc,
            }}>
            <Image
              source={service.glyph}
              resizeMode="contain"
              style={{ width: logo * 0.62, height: logo * 0.62 }}
            />
          </View>
        ) : (
          <Image
            source={service.glyph}
            resizeMode="contain"
            tintColor={service.mark.tint}
            style={{ width: logo, height: logo }}
          />
        )
      ) : (
        <Text
          style={[
            styles.letter,
            { fontSize: Math.round(size * 0.4), color: subscription.color || palette.navy },
          ]}>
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
    backgroundColor: palette.tile,
    ...tileShadow,
  },
  letter: {
    fontWeight: '800',
  },
});
