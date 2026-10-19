/**
 * Лимиты полей — зеркало `firestore.rules`.
 *
 * Правила проверяют каждую запись на сервере; клиент должен отсекать те же
 * случаи до отправки. Иначе пользователь видит «сохранено», а через мгновение
 * запись откатывается с `permission-denied` и без внятного сообщения.
 *
 * `size()` в правилах считает **символы** (проверено на устройстве: название
 * категории из 28 русских букв проходит лимит 40), поэтому здесь тоже символы.
 */

export const LIMITS = {
  /** expenses.amount / incomes.amount: положительное, не больше 100 млн. */
  moneyAmount: 100_000_000,
  /** subscriptions.price: от 0 до 1 млн. */
  subscriptionPrice: 1_000_000,
  /** categories.name */
  categoryName: 40,
  /** goals.title */
  goalTitle: 60,
  /** subscriptions.name */
  subscriptionName: 60,
  /** Комментарий к операции: правила его не проверяют, но и мегабайт не нужен. */
  comment: 200,
} as const;

/** Есть ли в строке лишние символы сверх лимита. */
export function exceeds(value: string, limit: number): boolean {
  return value.length > limit;
}
