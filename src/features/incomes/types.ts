export type Income = {
  id: string;
  amount: number;
  categoryKey: string;
  categoryName: string;
  categoryIcon: string;
  comment: string;
  receivedAt: Date;
  createdAt: Date | null;
  pending: boolean;
};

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
  // Use single-codepoint emoji to stay within Firestore's icon.size() <= 8 rule.
  { key: 'freelance', name: 'Фриланс', icon: '💻' },
  { key: 'gift', name: 'Подарки', icon: '🎁' },
  { key: 'interest', name: 'Проценты и вклады', icon: '📈' },
  { key: 'cashback', name: 'Кэшбэк', icon: '💳' },
  { key: 'other', name: 'Другое', icon: '➕' },
];
