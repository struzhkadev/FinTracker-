/**
 * Валюты, доступные в приложении.
 *
 * Валюта хранится в профиле пользователя (users/{uid}.currency) — кодом
 * (`BYN`), а не названием. Название — это подпись интерфейса, поэтому оно
 * берётся из словаря по ключу `currency.<код>` и переводится при отрисовке.
 * Благодаря коду смена языка не требует миграции данных.
 */
import type { TranslationKey } from '@/i18n';

export type Currency = {
  code: string;
  /** Ключ названия в словаре: `currency.BYN`. */
  nameKey: TranslationKey;
  symbol: string;
};

export const CURRENCIES: Currency[] = [
  { code: 'BYN', nameKey: 'currency.BYN', symbol: 'Br' },
  { code: 'USD', nameKey: 'currency.USD', symbol: '$' },
  { code: 'EUR', nameKey: 'currency.EUR', symbol: '€' },
  { code: 'RUB', nameKey: 'currency.RUB', symbol: '₽' },
  { code: 'PLN', nameKey: 'currency.PLN', symbol: 'zł' },
  { code: 'KZT', nameKey: 'currency.KZT', symbol: '₸' },
  { code: 'UAH', nameKey: 'currency.UAH', symbol: '₴' },
  { code: 'GEL', nameKey: 'currency.GEL', symbol: '₾' },
];

export const DEFAULT_CURRENCY = 'BYN';

export function findCurrency(code: string): Currency | undefined {
  return CURRENCIES.find((currency) => currency.code === code);
}

/** Символ валюты для полей ввода: «Сумма, Br». */
export function currencySymbol(code: string): string {
  return findCurrency(code)?.symbol ?? code;
}
