import { useCallback, useEffect, useMemo, useState } from 'react';

import { MoneyEntryForm, type MoneyEntryValue } from '@/components/money-entry-form';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { createIncome, subscribeToIncomes } from '@/features/incomes/repository';
import { useAuthStore } from '@/store/auth-store';
import { palette } from '@/theme/palette';

/**
 * Экран добавления дохода.
 *
 * Источники дохода пользователь ведёт сам — на экране категорий (Профиль →
 * Категории), ровно как расходные категории. Поэтому здесь нет ни встроенного
 * списка из кода, ни варианта «Свой»: оба делали логику двух форм разной —
 * расход без категорий честно просил их добавить, а доход молча показывал
 * источники, которых пользователь не заводил.
 *
 * Своих источников нет — форма показывает ту же подсказку со ссылкой на
 * категории, что и расход.
 */
export default function AddIncomeScreen() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const [sources, setSources] = useState<Category[]>([]);
  const [isLoadingSources, setIsLoadingSources] = useState(true);
  /** Источник последнего дохода — его и предлагаем. */
  const [lastSourceId, setLastSourceId] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;

    return subscribeToCategories(uid, (items) => {
      setSources(items.filter((item) => item.kind === 'income'));
      setIsLoadingSources(false);
    });
  }, [uid]);

  useEffect(() => {
    if (!uid) return;

    // Список приходит свежими сверху — первой берём самую новую запись.
    return subscribeToIncomes(uid, (items) => {
      setLastSourceId(items[0]?.categoryKey ?? null);
    });
  }, [uid]);

  const categories = useMemo(
    () => sources.map((item) => ({ id: item.id, name: item.name, icon: item.icon })),
    [sources],
  );

  // Источник мог быть удалён: подставляем только существующий.
  const defaultCategoryId =
    lastSourceId && sources.some((source) => source.id === lastSourceId) ? lastSourceId : null;

  const handleSubmit = useCallback(
    async (value: MoneyEntryValue) => {
      if (!uid) {
        throw new Error('Сессия истекла. Войдите заново.');
      }

      // Возврат делает форма: она закрывается сразу после отправки, а второй
      // `router.back()` уводил на шаг назад.
      await createIncome(uid, {
        amount: value.amount,
        categoryKey: value.categoryId,
        categoryName: value.categoryName,
        categoryIcon: value.categoryIcon,
        comment: value.comment,
        receivedAt: value.date,
      });
    },
    [uid],
  );

  return (
    <MoneyEntryForm
      title="Новый доход"
      amountLabel="Сумма"
      categoryLabel="Источник"
      categories={categories}
      isLoadingCategories={isLoadingSources}
      emptyCategoriesHint="Источников дохода нет. Без источника доход не сохранить — добавьте его на экране категорий."
      commentPlaceholder="Например, зарплата за октябрь"
      saveLabel="Сохранить доход"
      accentColor={palette.success}
      onAccentColor={palette.card}
      allowCategorySetup
      defaultCategoryId={defaultCategoryId}
      onSubmit={handleSubmit}
    />
  );
}
