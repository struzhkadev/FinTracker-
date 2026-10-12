/**
 * Форматирование денежных сумм без зависимости от Intl:
 * поведение одинаково на всех платформах и в Hermes.
 */

/** 1234.5 → «1 234,50 BYN» */
export function formatMoney(value: number, currency: string): string {
  const [integer, fraction] = Math.abs(value).toFixed(2).split('.');
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const sign = value < 0 ? '−' : '';
  return `${sign}${grouped},${fraction} ${currency}`;
}
