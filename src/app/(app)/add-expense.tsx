import { useCallback, useEffect, useMemo, useState } from 'react';

import { MoneyEntryForm, type MoneyEntryValue } from '@/components/money-entry-form';
import { createExpense, subscribeToExpenses } from '@/features/expenses/repository';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { useTranslation } from '@/i18n';
import { useAuthStore } from '@/store/auth-store';
import { design } from '@/theme/design';

export default function AddExpenseScreen() {
  const { t } = useTranslation();
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const [rawCategories, setRawCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [lastCategoryId, setLastCategoryId] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;

    return subscribeToCategories(uid, (items) => {
      setRawCategories(items.filter((item) => item.kind === 'expense'));
      setIsLoadingCategories(false);
    });
  }, [uid]);

  useEffect(() => {
    if (!uid) return;

    return subscribeToExpenses(uid, (items) => {
      const lastManual = items.find((item) => item.source !== 'subscription');
      setLastCategoryId(lastManual?.categoryId ?? null);
    });
  }, [uid]);

  const categories = useMemo(
    () =>
      rawCategories.map((category) => ({
        id: category.id,
        name: category.name,
        icon: category.icon,
        presetKey: category.presetKey,
      })),
    [rawCategories],
  );

  const defaultCategoryId = useMemo(
    () =>
      lastCategoryId && categories.some((category) => category.id === lastCategoryId)
        ? lastCategoryId
        : null,
    [categories, lastCategoryId],
  );

  const handleSubmit = useCallback(
    async (value: MoneyEntryValue) => {
      if (!uid) {
        throw new Error(t('errors.noCurrentUser'));
      }

      await createExpense(uid, {
        amount: value.amount,
        categoryId: value.categoryId,
        categoryName: value.categoryName,
        categoryIcon: value.categoryIcon,
        comment: value.comment,
        spentAt: value.date,
      });
    },
    [uid, t],
  );

  return (
    <MoneyEntryForm
      title={t('entry.newExpense')}
      amountLabel={t('entry.amount')}
      categoryLabel={t('entry.category')}
      categories={categories}
      isLoadingCategories={isLoadingCategories}
      emptyCategoriesHint={t('entry.noCategoriesExpense')}
      commentPlaceholder={t('entry.commentExpensePlaceholder')}
      saveLabel={t('entry.saveExpense')}
      accentColor={design.card}
      onAccentColor={design.surface}
      tint="expense"
      allowCategorySetup
      defaultCategoryId={defaultCategoryId}
      onSubmit={handleSubmit}
    />
  );
}
