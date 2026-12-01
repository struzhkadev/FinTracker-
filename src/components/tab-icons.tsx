import { Image, type ImageSourcePropType } from 'react-native';

import analyticsIcon from '@/assets/Icons/Analytics.png';
import balanceIcon from '@/assets/Icons/Balance.png';
import homeIcon from '@/assets/Icons/Home.png';
import profileIcon from '@/assets/Icons/Profile.png';
import subscriptionsIcon from '@/assets/Icons/Subscriptions.png';

export type TabIconName = 'wallet' | 'analytics' | 'home' | 'subscriptions' | 'profile';

type TabIconProps = {
  name: TabIconName;
  size?: number;
  color: string;
};

// Pre-rasterized 8x PNGs tinted via tintColor (RN Image cannot render SVGs); preserves original aspect ratios.
const NAV_ARTWORK: Record<
  TabIconName,
  { source: ImageSourcePropType; width: number; height: number }
> = {
  wallet: { source: balanceIcon, width: 38, height: 29 },
  analytics: { source: analyticsIcon, width: 29, height: 29 },
  home: { source: homeIcon, width: 29, height: 33 },
  subscriptions: { source: subscriptionsIcon, width: 29, height: 32 },
  profile: { source: profileIcon, width: 29, height: 29 },
};

const ARTWORK_BASE = 29;

export function TabIcon({ name, size = 22, color }: TabIconProps) {
  const artwork = NAV_ARTWORK[name];
  const scale = size / ARTWORK_BASE;

  return (
    <Image
      source={artwork.source}
      resizeMode="contain"
      tintColor={color}
      style={{ width: artwork.width * scale, height: artwork.height * scale }}
    />
  );
}
