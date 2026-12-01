import type { ImageSourcePropType } from 'react-native';

import canvaLogo from '@/assets/services/canva-logo.png';
import chatgptGlyph from '@/assets/services/chatgpt.png';
import claudeLogo from '@/assets/services/claude-logo.png';
import figmaLogo from '@/assets/services/figma-logo.png';
import midjourneyLogo from '@/assets/services/midjourney-logo.png';
import type { SubscriptionCategory } from './types';

export type CatalogService = {
  key: string;
  name: string;
  category: SubscriptionCategory;
  color: string;
  glyph?: ImageSourcePropType;
  icon?: string;
  mark: {
    tint?: string;
    raw?: boolean;
    tile?: string;
  };
};

export const SERVICE_CATALOG: readonly CatalogService[] = [
  {
    key: 'spotify',
    name: 'Spotify',
    category: 'entertainment',
    color: '#1DB954',
    icon: 'spotify',
    mark: { tint: '#1DB954' },
  },
  {
    key: 'chatgpt',
    name: 'ChatGPT',
    category: 'software',
    color: '#0F172A',
    glyph: chatgptGlyph,
    mark: { tint: '#0B0F14' },
  },
  {
    key: 'claude',
    name: 'Claude',
    category: 'software',
    color: '#DA6F4C',
    glyph: claudeLogo,
    mark: { raw: true, tile: '#DA6F4C' },
  },
  {
    key: 'canva',
    name: 'Canva',
    category: 'software',
    color: '#00C4CC',
    glyph: canvaLogo,
    mark: { raw: true },
  },
  {
    key: 'figma',
    name: 'Figma',
    category: 'software',
    color: '#F24E1E',
    glyph: figmaLogo,
    mark: { raw: true },
  },
  {
    key: 'midjourney',
    name: 'Midjourney',
    category: 'software',
    color: '#111827',
    glyph: midjourneyLogo,
    mark: { raw: true },
  },
  {
    key: 'netflix',
    name: 'Netflix',
    category: 'entertainment',
    color: '#E50914',
    icon: 'netflix',
    mark: { tint: '#E50914' },
  },
  {
    key: 'applemusic',
    name: 'Apple Music',
    category: 'entertainment',
    color: '#FA243C',
    icon: 'apple',
    mark: { tint: '#FA243C' },
  },
];

export function findCatalogService(key: string | null): CatalogService | null {
  if (!key) return null;
  return SERVICE_CATALOG.find((service) => service.key === key) ?? null;
}

export function badgeFromName(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}
