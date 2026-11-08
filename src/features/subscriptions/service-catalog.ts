/**
 * Каталог сервисов: то, что пользователь выбирает в форме добавления,
 * вместо ручного ввода названия и цены.
 *
 * ## Как добавить иконку сервису
 *
 * 1. Положите PNG с **белым глифом на прозрачном фоне** в `assets/services/`
 *    (256×256 достаточно). Фон плашки задаётся здесь полем `color`, поэтому
 *    в картинке нужен только сам знак — так он остаётся резким на любом фоне.
 * 2. Импортируйте файл строкой вверху этого файла и укажите в поле `glyph`.
 *    Без `glyph` приложение нарисует плашку с буквой — это нормальный фолбэк
 *    для сервисов, для которых картинки нет.
 *
 * Официальные логотипы удобно брать из Wikimedia Commons:
 * у них есть готовые PNG нужного размера через API (`iiurlwidth`).
 */
import type { ImageSourcePropType } from 'react-native';

import chatgptGlyph from '@/assets/services/chatgpt.png';
import spotifyGlyph from '@/assets/services/spotify.png';
import type { TranslationKey } from '@/i18n';

import type { BillingPeriod, SubscriptionCategory } from './types';

export type CatalogService = {
  /** Стабильный ключ: попадает в документ подписки и не меняется при переименовании. */
  key: string;
  name: string;
  category: SubscriptionCategory;
  /** Тариф по умолчанию — его можно поменять в форме. */
  plan: string;
  /** Ключ перевода тарифа: подпись подставляется на языке интерфейса. */
  planKey?: TranslationKey;
  /** Цена по умолчанию, чтобы не искать её вручную. */
  price: number;
  period: BillingPeriod;
  /** Фон плашки с иконкой. */
  color: string;
  /** Белый глиф на прозрачном фоне. Если не задан — рисуется буква. */
  glyph?: ImageSourcePropType;
  /**
   * Как знак выглядит на белой плашке из макета.
   *
   * `tint` перекрашивает глиф: PNG у нас белый, а на белой плашке он должен быть
   * своего цвета (у ChatGPT — чёрный). `disc` рисует под глифом цветной круг —
   * так знак Spotify остаётся зелёным диском с белыми волнами.
   */
  mark: { tint: string; disc?: string };
  /** Поддерживает ли сервис паузу. */
  canPause: boolean;
};

export const SERVICE_CATALOG: readonly CatalogService[] = [
  {
    key: 'spotify',
    name: 'Spotify Premium',
    category: 'entertainment',
    plan: 'Индивидуальный',
    planKey: 'subscriptions.plan.individual',
    price: 9.99,
    period: 'month',
    color: '#1DB954',
    glyph: spotifyGlyph,
    mark: { tint: '#FFFFFF', disc: '#1ED760' },
    canPause: true,
  },
  {
    key: 'chatgpt',
    name: 'ChatGPT Plus',
    category: 'software',
    plan: 'Plus',
    price: 19.99,
    period: 'month',
    color: '#0F172A',
    glyph: chatgptGlyph,
    mark: { tint: '#0B0F14' },
    canPause: false,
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
