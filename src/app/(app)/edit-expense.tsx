import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MoneyEntryForm, type MoneyEntryValue } from '@/components/money-entry-form';
import { getExpense, updateExpense } from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { useAuthStore } from '@/store/auth-store';
import { palette } from '@/theme/palette';

/**
 * Правка уже внесённого расхода.
 *
 * Экран открывается по id (из ленты на Балансе), читает запись один раз и
 * отдаёт её общей форме ввода — той же, что и при создании. `createdAt` не
 * меняется: он про то, когда запись завели.
 */
export default function EditExpenseScreen() {
  const router = useRouter();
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
        throw new Error('Сессия истекла. Войдите заново.');
      }

      await updateExpense(uid, id, {
        amount: value.amount,
        categoryId: value.categoryId,
        categoryName: value.categoryName,
        categoryIcon: value.categoryIcon,
        comment: value.comment,
        spentAt: value.date,
      });
      router.back();
    },
    [uid, id, router],
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.state} edges={['top']}>
        <ActivityIndicator color={palette.accent} />
      </SafeAreaView>
    );
  }

  if (!expense) {
    return (
      <SafeAreaView style={styles.state} edges={['top']}>
        <Text style={styles.stateText}>Запись не найдена — возможно, её удалили.</Text>
      </SafeAreaView>
    );
  }

  return (
    <MoneyEntryForm
      title="Изменить расход"
      amountLabel="Сумма"
      categoryLabel="Категория"
      categories={categories.map((category) => ({
        id: category.id,
        name: category.name,
        icon: category.icon,
      }))}
      emptyCategoriesHint="Категорий нет. Без категории расход не сохранить — добавьте её на экране категорий."
      commentPlaceholder="Например, обед с коллегами"
      saveLabel="Сохранить изменения"
      accentColor={palette.accent}
      onAccentColor={palette.card}
      allowCategorySetup
      initialValue={{
        amount: expense.amount,
        categoryId: expense.categoryId,
        categoryName: expense.categoryName,
        categoryIcon: expense.categoryIcon,
        comment: expense.comment,
        date: expense.spentAt,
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
    backgroundColor: palette.background,
  },
  stateText: {
    color: palette.textMuted,
    fontSize: 15,
    textAlign: 'center',
  },
});
