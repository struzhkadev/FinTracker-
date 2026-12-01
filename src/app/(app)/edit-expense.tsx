import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MoneyEntryForm, type MoneyEntryValue } from '@/components/money-entry-form';
import { StateScreen } from '@/components/state-screen';
import { getExpense, updateExpense } from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { translateNow, useTranslation } from '@/i18n';
import { toUserMessage } from '@/lib/errors';
import { goBackOrHome } from '@/lib/navigation';
import { useAuthStore } from '@/store/auth-store';
import { design } from '@/theme/design';

export default function EditExpenseScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [categoriesState, setCategoriesState] = useState<{
    uid: string | null;
    items: Category[];
  }>({ uid: null, items: [] });
  const [recordState, setRecordState] = useState<{
    key: string | null;
    item: Expense | null;
    error: string | null;
  }>({ key: null, item: null, error: null });

  const recordKey = uid && id ? `${uid}:${id}` : null;

  useEffect(() => {
    if (!uid) return;

    return subscribeToCategories(uid, (items) => {
      setCategoriesState({
        uid,
        items: items.filter((item) => item.kind === 'expense'),
      });
    });
  }, [uid]);

  useEffect(() => {
    if (!uid || !id) return;

    const activeKey = `${uid}:${id}`;
    let cancelled = false;

    void getExpense(uid, id)
      .then((item) => {
        if (cancelled) return;
        setRecordState({ key: activeKey, item, error: null });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const fallback = translateNow('errors.loadFailed', { what: translateNow('data.expenses') });
        setRecordState({ key: activeKey, item: null, error: toUserMessage(error, fallback) });
      });

    return () => {
      cancelled = true;
    };
  }, [uid, id]);

  const rawCategories = useMemo(
    () => (uid && categoriesState.uid === uid ? categoriesState.items : []),
    [uid, categoriesState],
  );
  const isLoadingCategories = Boolean(uid) && categoriesState.uid !== uid;
  const isLoadingRecord = recordKey !== null && recordState.key !== recordKey;
  const expense = recordState.key === recordKey ? recordState.item : null;
  const loadError = recordState.key === recordKey ? recordState.error : null;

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

  const initialValue = useMemo(() => {
    if (!expense) return undefined;
    const currentCategory = rawCategories.find((category) => category.id === expense.categoryId);
    return {
      amount: expense.amount,
      categoryId: expense.categoryId,
      categoryName: expense.categoryName,
      categoryIcon: expense.categoryIcon,
      comment: expense.comment,
      date: expense.spentAt,
      presetKey: currentCategory?.presetKey ?? null,
    };
  }, [expense, rawCategories]);

  const handleSubmit = useCallback(
    async (value: MoneyEntryValue) => {
      if (!uid || !id) {
        throw new Error(t('errors.noCurrentUser'));
      }

      await updateExpense(uid, id, {
        amount: value.amount,
        categoryId: value.categoryId,
        categoryName: value.categoryName,
        categoryIcon: value.categoryIcon,
        comment: value.comment,
        spentAt: value.date,
      });
    },
    [uid, id, t],
  );

  if (!id) {
    return (
      <StateScreen
        message={t('entry.notSelected')}
        onBack={() => goBackOrHome(router)}
      />
    );
  }

  if (isLoadingRecord || isLoadingCategories) {
    return (
      <SafeAreaView style={styles.state} edges={['top']}>
        <ActivityIndicator color={design.card} />
      </SafeAreaView>
    );
  }

  if (loadError) {
    return <StateScreen message={loadError} onBack={() => goBackOrHome(router)} />;
  }

  if (!expense) {
    return (
      <StateScreen
        message={t('entry.notFound')}
        onBack={() => goBackOrHome(router)}
      />
    );
  }

  return (
    <MoneyEntryForm
      title={t('entry.editExpense')}
      amountLabel={t('entry.amount')}
      categoryLabel={t('entry.category')}
      categories={categories}
      emptyCategoriesHint={t('entry.noCategoriesExpense')}
      commentPlaceholder={t('entry.commentExpensePlaceholder')}
      saveLabel={t('entry.saveChanges')}
      accentColor={design.card}
      onAccentColor={design.surface}
      tint="expense"
      allowCategorySetup
      initialValue={initialValue}
      onSubmit={handleSubmit}
    />
  );
}

const styles = StyleSheet.create({
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: design.page,
  },
});
