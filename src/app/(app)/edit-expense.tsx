import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MoneyEntryForm, type MoneyEntryValue } from '@/components/money-entry-form';
import { StateScreen } from '@/components/state-screen';
import { getExpense, updateExpense } from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { useTranslation } from '@/i18n';
import { goBackOrHome } from '@/lib/navigation';
import { useAuthStore } from '@/store/auth-store';
import { design } from '@/theme/design';

/**
 * Правка уже внесённого расхода.
 *
 * Экран открывается по id (из ленты на Балансе), читает запись один раз и
 * отдаёт её общей форме ввода — той же, что и при создании. `createdAt` не
 * меняется: он про то, когда запись завели.
 */
export default function EditExpenseScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [expense, setExpense] = useState<Expense | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;

    return subscribeToCategories(uid, (items) =>
      setCategories(items.filter((item) => item.kind === 'expense')),
    );
  }, [uid]);

  useEffect(() => {
    if (!uid || !id) return;

    let cancelled = false;
    void getExpense(uid, id)
      .then((item) => {
        if (cancelled) return;
        setExpense(item);
        setIsLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [uid, id]);

  const handleSubmit = useCallback(
    async (value: MoneyEntryValue) => {
      if (!uid || !id) {
        throw new Error(t('errors.noCurrentUser'));
      }

      // Экран закрывает форма: она уходит назад сразу после отправки.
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

  /** Без id читать нечего: иначе индикатор загрузки висел бы вечно. */
  if (!id) {
    return (
      <StateScreen
        message={t('entry.notSelected')}
        onBack={() => goBackOrHome(router)}
      />
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.state} edges={['top']}>
        <ActivityIndicator color={design.card} />
      </SafeAreaView>
    );
  }

  if (!expense) {
    return (
      <StateScreen
        message={t('entry.notFound')}
        onBack={() => goBackOrHome(router)}
      />
    );
  }

  const currentCategory = categories.find((category) => category.id === expense.categoryId);

  return (
    <MoneyEntryForm
      title={t('entry.editExpense')}
      amountLabel={t('entry.amount')}
      categoryLabel={t('entry.category')}
      categories={categories.map((category) => ({
        id: category.id,
        name: category.name,
        icon: category.icon,
        presetKey: category.presetKey,
      }))}
      emptyCategoriesHint={t('entry.noCategoriesExpense')}
      commentPlaceholder={t('entry.commentExpensePlaceholder')}
      saveLabel={t('entry.saveChanges')}
      accentColor={design.card}
      onAccentColor={design.surface}
      tint="expense"
      allowCategorySetup
      initialValue={{
        amount: expense.amount,
        categoryId: expense.categoryId,
        categoryName: expense.categoryName,
        categoryIcon: expense.categoryIcon,
        comment: expense.comment,
        date: expense.spentAt,
        presetKey: currentCategory?.presetKey ?? null,
      }}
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
  stateText: {
    color: design.muted,
    fontSize: 15,
    textAlign: 'center',
  },
});
