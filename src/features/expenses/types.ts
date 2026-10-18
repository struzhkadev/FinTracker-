/**
 * Модель расхода.
 *
 * В базе документ лежит в `users/{uid}/expenses/{id}` — см. repository.ts.
 *
 * Категория хранится в двух видах: `categoryId` (ссылка на
 * users/{uid}/categories) и денормализованные `categoryName`/`categoryIcon`.
 * Это осознанный размен: отчёты читают подпись прямо из траты, поэтому
 * удаление или переименование категории не ломает историю и не требует
 * соединения коллекций. Плата — старая трата сохраняет прежнее название.
 */

/** Откуда взялась запись: ввели руками или её создал график подписки. */
export type ExpenseSource = 'manual' | 'subscription';

export type Expense = {
  /** Идентификатор документа в Firestore. */
  id: string;
  amount: number;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  comment: string;
  /** Когда потрачено. */
  spentAt: Date;
  createdAt: Date | null;
  source: ExpenseSource;
  /** Подписка-источник; null у ручных трат. */
  subscriptionId: string | null;
  /**
   * Запись сохранена локально и ждёт отправки на сервер. Нужна, чтобы офлайн
   * пользователь видел: данные не потеряны, они просто в очереди.
   */
  pending: boolean;
};

/** Данные из формы добавления. */
export type NewExpense = {
  amount: number;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  comment: string;
  spentAt: Date;
};
