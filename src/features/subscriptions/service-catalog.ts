/**
 * Каталог сервисов: то, что пользователь выбирает в форме добавления.
 *
 * Названия — только сам сервис, без тарифа: тариф и цену человек вводит сам,
 * потому что у одного сервиса их несколько (Plus, Pro, Family) и фиксированная
 * карточка на каждый тариф засоряла бы список.
 *
 * ## Как добавить иконку сервису
 *
 * 1. Положите PNG с прозрачным фоном в `assets/services/` (256×256 достаточно)
 *    и укажите в поле `glyph`.
 * 2. Либо используйте готовую иконку набора: поле `icon` (MaterialCommunityIcons).
 * 3. Если иконки нет — рисуется первая буква названия цветом бренда.
 */
import type { ImageSourcePropType } from 'react-native';

import canvaLogo from '@/assets/services/canva-logo.png';
import chatgptGlyph from '@/assets/services/chatgpt.png';
import claudeLogo from '@/assets/services/claude-logo.png';
import figmaLogo from '@/assets/services/figma-logo.png';
import midjourneyLogo from '@/assets/services/midjourney-logo.png';
import type { SubscriptionCategory } from './types';

export type CatalogService = {
  /** Стабильный ключ: попадает в документ подписки и не меняется при переименовании. */
  key: string;
  name: string;
  category: SubscriptionCategory;
  /** Брендовый цвет: им рисуется буква, если иконки нет. */
  color: string;
  /** Логотип с прозрачным фоном. Если не задан — иконка набора или буква. */
  glyph?: ImageSourcePropType;
  /** Иконка из MaterialCommunityIcons (брендовые: spotify, netflix, apple…). */
  icon?: string;
  mark: {
    /** Цвет знака на белой плашке (для одноцветных глифов). */
    tint?: string;
    /** Подложка-круг под белым глифом (Spotify, ChatGPT). */
    disc?: string;
    /** Логотип уже цветной — рисовать как есть, без перекраски. */
    raw?: boolean;
    /** Фон самой плашки (например, оранжевый квадрат Claude). */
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
    // Логотип белый: на белой плашке его не видно, поэтому плитка брендовая.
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

/** Иконка сервиса по ключу подписки: null, если сервис добавлен вручную. */
export function findCatalogService(key: string | null): CatalogService | null {
  if (!key) return null;
  return SERVICE_CATALOG.find((service) => service.key === key) ?? null;
}

/** Первая буква названия — для плашки подписки, у которой нет иконки. */
export function badgeFromName(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}
