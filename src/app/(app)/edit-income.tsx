import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MoneyEntryForm, type MoneyEntryValue } from '@/components/money-entry-form';
import { StateScreen } from '@/components/state-screen';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { getIncome, updateIncome } from '@/features/incomes/repository';
import { INCOME_CATEGORIES, type Income } from '@/features/incomes/types';
import { goBackOrHome } from '@/lib/navigation';
import { useAuthStore } from '@/store/auth-store';
import { palette } from '@/theme/palette';

/**
 * Правка уже внесённого дохода.
 *
 * Логика та же, что у правки расхода: открывается по id, читает запись и отдаёт
 * её общей форме. Список источников — свои категории, а если их нет, привычный
 * список из кода, как и на экране создания.
 */
export default function EditIncomeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [sources, setSources] = useState<Category[]>([]);
  const [income, setIncome] = useState<Income | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;

    return subscribeToCategories(uid, (items) =>
      setSources(items.filter((item) => item.kind === 'income')),
    );
  }, [uid]);

  useEffect(() => {
    if (!uid || !id) return;

    let cancelled = false;
    void getIncome(uid, id)
      .then((item) => {
        if (cancelled) return;
        setIncome(item);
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

  const categories = useMemo(() => {
    if (sources.length === 0) {
      return INCOME_CATEGORIES.map((item) => ({ id: item.key, name: item.name, icon: item.icon }));
    }

    return sources.map((item) => ({ id: item.id, name: item.name, icon: item.icon }));
  }, [sources]);

  const handleSubmit = useCallback(
    async (value: MoneyEntryValue) => {
      if (!uid || !id) {
        throw new Error('Сессия истекла. Войдите заново.');
      }

      // Экран закрывает форма: она уходит назад сразу после отправки.
      await updateIncome(uid, id, {
        amount: value.amount,
        categoryKey: value.categoryId,
        categoryName: value.categoryName,
        categoryIcon: value.categoryIcon,
        comment: value.comment,
        receivedAt: value.date,
      });
    },
    [uid, id],
  );

  if (!id) {
    return (
      <StateScreen
        message="Запись не выбрана — откройте её из списка операций."
        onBack={() => goBackOrHome(router)}
      />
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.state} edges={['top']}>
        <ActivityIndicator color={palette.success} />
      </SafeAreaView>
    );
  }

  if (!income) {
    return (
      <StateScreen
        message="Запись не найдена — возможно, её удалили."
        onBack={() => goBackOrHome(router)}
      />
    );
  }

  return (
    <MoneyEntryForm
      title="Изменить доход"
      amountLabel="Сумма"
      categoryLabel="Источник"
      categories={categories}
      emptyCategoriesHint="Список источников дохода пуст."
      commentPlaceholder="Например, зарплата за октябрь"
      saveLabel="Сохранить изменения"
      accentColor={palette.success}
      onAccentColor={palette.card}
      allowCustomCategory
      initialValue={{
        amount: income.amount,
        categoryId: income.categoryKey,
        categoryName: income.categoryName,
        categoryIcon: income.categoryIcon,
        comment: income.comment,
        date: income.receivedAt,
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
