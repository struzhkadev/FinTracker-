/**
 * Модель дохода.
 *
 * В базе документ лежит в `users/{uid}/incomes/{id}` — см. repository.ts.
 *
 * Категории доходов, в отличие от расходных, заданы списком, а не коллекцией:
 * их набор стабилен (зарплата, фриланс, подарки), а расходные категории
 * пользователь правит сам ещё в онбординге — см. users/{uid}/categories.
 * Поэтому здесь хранится `categoryKey` из списка ниже плюс денормализованные
 * подпись и иконка: отчёт читает их прямо из записи.
 */

export type Income = {
  /** Идентификатор документа в Firestore. */
  id: string;
  amount: number;
  categoryKey: string;
  categoryName: string;
  categoryIcon: string;
  comment: string;
  /** Когда доход получен. */
  receivedAt: Date;
  createdAt: Date | null;
  /** Сохранено локально и ждёт отправки на сервер (офлайн). */
  pending: boolean;
};

/** Данные из формы добавления. */
export type NewIncome = {
  amount: number;
  categoryKey: string;
  categoryName: string;
  categoryIcon: string;
  comment: string;
  receivedAt: Date;
};

export type IncomeCategory = {
  key: string;
  name: string;
  icon: string;
};

export const INCOME_CATEGORIES: IncomeCategory[] = [
  { key: 'salary', name: 'Зарплата', icon: '💼' },
  // Ноутбук, а не «человек за ноутбуком»: та эмодзи занимает 11 байт, а правило
  // Firestore пускает иконку не длиннее 8 — категория с ней не сохранялась.
  { key: 'freelance', name: 'Фриланс', icon: '💻' },
  { key: 'gift', name: 'Подарки', icon: '🎁' },
  { key: 'interest', name: 'Проценты и вклады', icon: '📈' },
  { key: 'cashback', name: 'Кэшбэк', icon: '💳' },
  { key: 'other', name: 'Другое', icon: '➕' },
];
