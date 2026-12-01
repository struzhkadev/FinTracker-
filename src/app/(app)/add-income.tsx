import { useCallback, useEffect, useMemo, useState } from 'react';

import { MoneyEntryForm, type MoneyEntryValue } from '@/components/money-entry-form';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { createIncome, subscribeToIncomes } from '@/features/incomes/repository';
import { useTranslation } from '@/i18n';
import { useAuthStore } from '@/store/auth-store';
import { design } from '@/theme/design';

export default function AddIncomeScreen() {
  const { t } = useTranslation();
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const [sources, setSources] = useState<Category[]>([]);
  const [isLoadingSources, setIsLoadingSources] = useState(true);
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

  const defaultCategoryId = useMemo(() => {
    if (!lastSourceId) return null;
    const match = sources.find(
      (source) => source.presetKey === `income.${lastSourceId}` || source.id === lastSourceId,
    );
    return match?.id ?? null;
  }, [sources, lastSourceId]);

  const handleSubmit = useCallback(
    async (value: MoneyEntryValue) => {
      if (!uid) {
        throw new Error(t('errors.noCurrentUser'));
      }

      const source = sources.find((item) => item.id === value.categoryId);
      const categoryKey = source?.presetKey?.startsWith('income.')
        ? source.presetKey.slice('income.'.length)
        : value.categoryId;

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
