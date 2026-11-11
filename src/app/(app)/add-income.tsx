import { useCallback, useEffect, useMemo, useState } from 'react';

import { MoneyEntryForm, type MoneyEntryValue } from '@/components/money-entry-form';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { createIncome, subscribeToIncomes } from '@/features/incomes/repository';
import { useTranslation } from '@/i18n';
import { useAuthStore } from '@/store/auth-store';
import { design } from '@/theme/design';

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
  const { t } = useTranslation();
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
    () =>
      sources.map((item) => ({
        id: item.id,
        name: item.name,
        icon: item.icon,
        presetKey: item.presetKey,
      })),
    [sources],
  );

  // Источник мог быть удалён: подставляем только существующий.
  const defaultCategoryId =
    lastSourceId && sources.some((source) => source.id === lastSourceId) ? lastSourceId : null;

  const handleSubmit = useCallback(
    async (value: MoneyEntryValue) => {
      if (!uid) {
        throw new Error(t('errors.noCurrentUser'));
      }

      // В записи дохода ключ источника хранится как `salary`, а не как id
      // документа категории: по нему `operationTitle()` находит перевод.
      // У своей категории ключа нет — остаётся id, а подпись берётся из name.
      const source = sources.find((item) => item.id === value.categoryId);
      const categoryKey = source?.presetKey?.startsWith('income.')
        ? source.presetKey.slice('income.'.length)
        : value.categoryId;

      // Возврат делает форма: она закрывается сразу после отправки, а второй
      // `router.back()` уводил на шаг назад.
      await createIncome(uid, {
        amount: value.amount,
        categoryKey,
        categoryName: value.categoryName,
        categoryIcon: value.categoryIcon,
        comment: value.comment,
        receivedAt: value.date,
      });
    },
    [uid, sources, t],
  );

  return (
    <MoneyEntryForm
      title={t('entry.newIncome')}
      amountLabel={t('entry.amount')}
      categoryLabel={t('entry.source')}
      categories={categories}
      isLoadingCategories={isLoadingSources}
      emptyCategoriesHint={t('entry.noSourcesIncome')}
      commentPlaceholder={t('entry.commentIncomePlaceholder')}
      saveLabel={t('entry.saveIncome')}
      accentColor={design.card}
      onAccentColor={design.surface}
      tint="income"
      allowCategorySetup
      defaultCategoryId={defaultCategoryId}
      onSubmit={handleSubmit}
    />
  );
}
