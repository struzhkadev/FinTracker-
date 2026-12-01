export type ExpenseSource = 'manual' | 'subscription';

export type Expense = {
  id: string;
  amount: number;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  comment: string;
  spentAt: Date;
  createdAt: Date | null;
  source: ExpenseSource;
  subscriptionId: string | null;
  pending: boolean;
};

export type NewExpense = {
  amount: number;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  comment: string;
  spentAt: Date;
};
