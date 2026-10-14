/**
 * Валюты, доступные в приложении.
 *
 * Валюта хранится в профиле пользователя (users/{uid}.currency) и используется
 * для форматирования всех сумм. Сменить её можно позже в настройках.
 */
export type Currency = {
  code: string;
  name: string;
  symbol: string;
};

export const CURRENCIES: Currency[] = [
  { code: 'BYN', name: 'Белорусский рубль', symbol: 'Br' },
  { code: 'USD', name: 'Доллар США', symbol: '$' },
  { code: 'EUR', name: 'Евро', symbol: '€' },
  { code: 'RUB', name: 'Российский рубль', symbol: '₽' },
  { code: 'PLN', name: 'Польский злотый', symbol: 'zł' },
  { code: 'KZT', name: 'Казахстанский тенге', symbol: '₸' },
  { code: 'UAH', name: 'Украинская гривна', symbol: '₴' },
  { code: 'GEL', name: 'Грузинский лари', symbol: '₾' },
];

export const DEFAULT_CURRENCY = 'BYN';

export function findCurrency(code: string): Currency | undefined {
  return CURRENCIES.find((currency) => currency.code === code);
}
