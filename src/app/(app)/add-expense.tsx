import { useCallback, useEffect, useState } from 'react';

import { MoneyEntryForm, type MoneyEntryValue } from '@/components/money-entry-form';
import { createExpense } from '@/features/expenses/repository';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { useAuthStore } from '@/store/auth-store';
import { palette } from '@/theme/palette';

/**
 * Экран добавления расхода.
 *
 * Категории берутся из тех, что пользователь выбрал в онбординге
 * (users/{uid}/categories): расход без категории не сохранится,
 * иначе отчёт «по категориям» потеряет строку.
 */
export default function AddExpenseScreen() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const [categories, setCategories] = useState<Category[]>([]);
  /** Категории приходят подпиской: до первого снимка нельзя писать «их нет». */
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);

  useEffect(() => {
    if (!uid) return;

    // Источники дохода лежат в той же коллекции, что и категории расходов —
    // здесь нужны только расходные.
    return subscribeToCategories(uid, (items) => {
      setCategories(items.filter((item) => item.kind === 'expense'));
      setIsLoadingCategories(false);
    });
  }, [uid]);

  const handleSubmit = useCallback(
    async (value: MoneyEntryValue) => {
      if (!uid) {
        throw new Error('Сессия истекла. Войдите заново.');
      }

      // Возврат на предыдущий экран делает форма: она закрывается сразу после
      // отправки, а второй `router.back()` уводил на шаг назад или в пустоту.
      await createExpense(uid, {
        amount: value.amount,
        categoryId: value.categoryId,
        categoryName: value.categoryName,
        categoryIcon: value.categoryIcon,
        comment: value.comment,
        spentAt: value.date,
      });
    },
    [uid],
  );

  return (
    <MoneyEntryForm
      title="Новый расход"
      amountLabel="Сумма"
      categoryLabel="Категория"
      categories={categories.map((category) => ({
        id: category.id,
        name: category.name,
        icon: category.icon,
      }))}
      isLoadingCategories={isLoadingCategories}
      emptyCategoriesHint="Категорий нет. Без категории расход не сохранить — добавьте её на экране категорий."
      commentPlaceholder="Например, обед с коллегами"
      saveLabel="Сохранить расход"
      accentColor={palette.accent}
      onAccentColor={palette.card}
      allowCategorySetup
      onSubmit={handleSubmit}
    />
  );
}
