import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image, StyleSheet, Text, View } from 'react-native';

import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

import { findCatalogService } from '../service-catalog';
import type { Subscription } from '../types';

type ServiceBadgeProps = {
  subscription: Pick<Subscription, 'serviceKey' | 'name' | 'color' | 'badge'>;
  size?: number;
};

/**
 * Плашка сервиса из макета: квадрат с мягким скруглением, внутри — знак сервиса.
 *
 * Без тени: на макете иконки стоят плоско, тень есть только у самой карточки.
 * Знак берётся из каталога: иконка набора (Spotify, Netflix, Apple), логотип
 * с прозрачным фоном (Canva, Figma, Midjourney) или первая буква названия
 * цветом бренда — так список остаётся читаемым даже для сервисов вне каталога.
 */
export function ServiceBadge({ subscription, size = 52 }: ServiceBadgeProps) {
  const service = findCatalogService(subscription.serviceKey);
  const logo = Math.round(size * 0.64);
  const letterColor = service?.mark.tint ?? service?.color ?? subscription.color ?? design.card;
  const tileColor = service?.mark.tile ?? design.surface;

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.27),
          backgroundColor: tileColor,
        },
      ]}>
      {service?.icon ? (
        <MaterialCommunityIcons
          name={service.icon as never}
          size={logo}
          color={service.mark.tint ?? subscription.color}
        />
      ) : service?.glyph ? (
        service.mark.raw ? (
          // Цветной логотип рисуем как есть, не перекрашивая.
          <Image
            source={service.glyph}
            resizeMode="contain"
            style={{ width: logo, height: logo }}
          />
        ) : service.mark.disc ? (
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
        <Text style={[styles.letter, { fontSize: Math.round(size * 0.4), color: letterColor }]}>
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
  },
  letter: {
    fontFamily: fonts.bold,
  },
});
