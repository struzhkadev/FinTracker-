import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MoneyEntryForm, type MoneyEntryValue } from '@/components/money-entry-form';
import { StateScreen } from '@/components/state-screen';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { getIncome, updateIncome } from '@/features/incomes/repository';
import type { Income } from '@/features/incomes/types';
import { useTranslation } from '@/i18n';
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
  const { t } = useTranslation();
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

  const handleSubmit = useCallback(
    async (value: MoneyEntryValue) => {
      if (!uid || !id) {
        throw new Error(t('errors.noCurrentUser'));
      }

      // Ключ источника — `salary`, а не id документа: по нему операция
      // находит перевод. Своя категория ключа не имеет, остаётся id.
      const source = sources.find((item) => item.id === value.categoryId);
      const categoryKey = source?.presetKey?.startsWith('income.')
        ? source.presetKey.slice('income.'.length)
        : value.categoryId;

      // Экран закрывает форма: она уходит назад сразу после отправки.
      await updateIncome(uid, id, {
        amount: value.amount,
        categoryKey,
        categoryName: value.categoryName,
        categoryIcon: value.categoryIcon,
        comment: value.comment,
        receivedAt: value.date,
      });
    },
    [uid, id, sources, t],
  );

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
        <ActivityIndicator color={palette.success} />
      </SafeAreaView>
    );
  }

  if (!income) {
    return (
      <StateScreen
        message={t('entry.notFound')}
        onBack={() => goBackOrHome(router)}
      />
    );
  }

  // Старая запись хранит ключ источника (`salary`), новая — id категории.
  // Ищем категорию по ключу, чтобы показать переведённую подпись.
  const currentSource =
    sources.find((source) => source.presetKey === `income.${income.categoryKey}`) ?? null;

  return (
    <MoneyEntryForm
      title={t('entry.editIncome')}
      amountLabel={t('entry.amount')}
      categoryLabel={t('entry.source')}
      categories={categories}
      emptyCategoriesHint={t('entry.noSourcesIncome')}
      commentPlaceholder={t('entry.commentIncomePlaceholder')}
      saveLabel={t('entry.saveChanges')}
      accentColor={palette.success}
      onAccentColor={palette.card}
      allowCategorySetup
      initialValue={{
        amount: income.amount,
        categoryId: currentSource?.id ?? income.categoryKey,
        categoryName: income.categoryName,
        categoryIcon: income.categoryIcon,
        comment: income.comment,
        date: income.receivedAt,
        presetKey:
          currentSource?.presetKey ??
          (income.categoryKey ? `income.${income.categoryKey}` : null),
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
