import { useCallback, useEffect, useState } from 'react';

import { MoneyEntryForm, type MoneyEntryValue } from '@/components/money-entry-form';
import { createExpense, subscribeToExpenses } from '@/features/expenses/repository';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { useTranslation } from '@/i18n';
import { useAuthStore } from '@/store/auth-store';
import { design } from '@/theme/design';

/**
 * Экран добавления расхода.
 *
 * Категории берутся из тех, что пользователь выбрал в онбординге
 * (users/{uid}/categories): расход без категории не сохранится,
 * иначе отчёт «по категориям» потеряет строку.
 *
 * Категория последней траты подставляется сразу: люди тратят на одно и то же,
 * и выбирать «Продукты» каждый раз — лишний тап на самой частой операции.
 */
export default function AddExpenseScreen() {
  const { t } = useTranslation();
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const [categories, setCategories] = useState<Category[]>([]);
  /** Категории приходят подпиской: до первого снимка нельзя писать «их нет». */
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  /** Категория последней траты — её и предлагаем. */
  const [lastCategoryId, setLastCategoryId] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;

    // Источники дохода лежат в той же коллекции, что и категории расходов —
    // здесь нужны только расходные.
    return subscribeToCategories(uid, (items) => {
      setCategories(items.filter((item) => item.kind === 'expense'));
      setIsLoadingCategories(false);
    });
  }, [uid]);

  useEffect(() => {
    if (!uid) return;

    // Список приходит свежими сверху — первой берём самую новую ручную трату.
    // Списания подписок пропускаем: у них служебная категория «Подписки»,
    // которой нет в списке, и форма открылась бы с нерабочей кнопкой.
    return subscribeToExpenses(uid, (items) => {
      const lastManual = items.find((item) => item.source !== 'subscription');
      setLastCategoryId(lastManual?.categoryId ?? null);
    });
  }, [uid]);

  // Категория могла быть удалена: подставляем только существующую.
  const defaultCategoryId =
    lastCategoryId && categories.some((category) => category.id === lastCategoryId)
      ? lastCategoryId
      : null;

  const handleSubmit = useCallback(
    async (value: MoneyEntryValue) => {
      if (!uid) {
        throw new Error(t('errors.noCurrentUser'));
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
    [uid, t],
  );

  return (
    <MoneyEntryForm
      title={t('entry.newExpense')}
      amountLabel={t('entry.amount')}
      categoryLabel={t('entry.category')}
      categories={categories.map((category) => ({
        id: category.id,
        name: category.name,
        icon: category.icon,
        presetKey: category.presetKey,
      }))}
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
