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
import { translateNow, useTranslation } from '@/i18n';
import { toUserMessage } from '@/lib/errors';
import { goBackOrHome } from '@/lib/navigation';
import { useAuthStore } from '@/store/auth-store';
import { design } from '@/theme/design';

export default function EditIncomeScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [sourcesState, setSourcesState] = useState<{
    uid: string | null;
    items: Category[];
  }>({ uid: null, items: [] });
  const [recordState, setRecordState] = useState<{
    key: string | null;
    item: Income | null;
    error: string | null;
  }>({ key: null, item: null, error: null });

  const recordKey = uid && id ? `${uid}:${id}` : null;

  useEffect(() => {
    if (!uid) return;

    return subscribeToCategories(uid, (items) => {
      setSourcesState({
        uid,
        items: items.filter((item) => item.kind === 'income'),
      });
    });
  }, [uid]);

  useEffect(() => {
    if (!uid || !id) return;

    const activeKey = `${uid}:${id}`;
    let cancelled = false;

    void getIncome(uid, id)
      .then((item) => {
        if (cancelled) return;
        setRecordState({ key: activeKey, item, error: null });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const fallback = translateNow('errors.loadFailed', { what: translateNow('data.incomes') });
        setRecordState({ key: activeKey, item: null, error: toUserMessage(error, fallback) });
      });

    return () => {
      cancelled = true;
    };
  }, [uid, id]);

  const sources = useMemo(
    () => (uid && sourcesState.uid === uid ? sourcesState.items : []),
    [uid, sourcesState],
  );
  const isLoadingSources = Boolean(uid) && sourcesState.uid !== uid;
  const isLoadingRecord = recordKey !== null && recordState.key !== recordKey;
  const income = recordState.key === recordKey ? recordState.item : null;
  const loadError = recordState.key === recordKey ? recordState.error : null;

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

  const initialValue = useMemo(() => {
    if (!income) return undefined;
    const currentSource =
      sources.find(
        (source) => source.presetKey === `income.${income.categoryKey}` || source.id === income.categoryKey,
      ) ?? null;
    const isBuiltInKey = INCOME_CATEGORIES.some((item) => item.key === income.categoryKey);
    return {
      amount: income.amount,
      categoryId: currentSource?.id ?? income.categoryKey,
      categoryName: income.categoryName,
      categoryIcon: income.categoryIcon,
      comment: income.comment,
      date: income.receivedAt,
      presetKey: currentSource?.presetKey ?? (isBuiltInKey ? `income.${income.categoryKey}` : null),
    };
  }, [income, sources]);

  const handleSubmit = useCallback(
    async (value: MoneyEntryValue) => {
      if (!uid || !id) {
        throw new Error(t('errors.noCurrentUser'));
      }

      const source = sources.find((item) => item.id === value.categoryId);
      const categoryKey = source?.presetKey?.startsWith('income.')
        ? source.presetKey.slice('income.'.length)
        : value.categoryId;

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

  if (isLoadingRecord || isLoadingSources) {
    return (
      <SafeAreaView style={styles.state} edges={['top']}>
        <ActivityIndicator color={design.card} />
      </SafeAreaView>
    );
  }

  if (loadError) {
    return <StateScreen message={loadError} onBack={() => goBackOrHome(router)} />;
  }

  if (!income) {
    return (
      <StateScreen
        message={t('entry.notFound')}
        onBack={() => goBackOrHome(router)}
      />
    );
  }

  return (
    <MoneyEntryForm
      title={t('entry.editIncome')}
      amountLabel={t('entry.amount')}
      categoryLabel={t('entry.source')}
      categories={categories}
      emptyCategoriesHint={t('entry.noSourcesIncome')}
      commentPlaceholder={t('entry.commentIncomePlaceholder')}
      saveLabel={t('entry.saveChanges')}
      accentColor={design.card}
      onAccentColor={design.surface}
      tint="income"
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
