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
          <Image
            source={service.glyph}
            resizeMode="contain"
            style={{ width: logo, height: logo }}
          />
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
