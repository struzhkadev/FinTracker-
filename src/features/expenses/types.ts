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
