import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { MoneyEntryForm, type MoneyEntryValue } from '@/components/money-entry-form';
import { createIncome } from '@/features/incomes/repository';
import { INCOME_CATEGORIES } from '@/features/incomes/types';
import { useAuthStore } from '@/store/auth-store';
import { palette } from '@/theme/palette';

/**
 * Экран добавления дохода.
 *
 * Категории доходов — фиксированный список (зарплата, фриланс, подарки):
 * в отличие от расходных, их не нужно править под себя, поэтому они не
 * хранятся в отдельной коллекции.
 */
export default function AddIncomeScreen() {
  const router = useRouter();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const handleSubmit = useCallback(
    async (value: MoneyEntryValue) => {
      if (!uid) {
        throw new Error('Сессия истекла. Войдите заново.');
      }

      await createIncome(uid, {
        amount: value.amount,
        categoryKey: value.categoryId,
        categoryName: value.categoryName,
        categoryIcon: value.categoryIcon,
        comment: value.comment,
        receivedAt: value.date,
      });
      router.back();
    },
    [uid, router],
  );

  return (
    <MoneyEntryForm
      title="Новый доход"
      amountLabel="Сумма"
      categoryLabel="Источник"
      categories={INCOME_CATEGORIES.map((category) => ({
        id: category.key,
        name: category.name,
        icon: category.icon,
      }))}
      emptyCategoriesHint="Список источников дохода пуст."
      commentPlaceholder="Например, зарплата за октябрь"
      saveLabel="Сохранить доход"
      accentColor={palette.success}
      onAccentColor={palette.card}
      onSubmit={handleSubmit}
    />
  );
}
