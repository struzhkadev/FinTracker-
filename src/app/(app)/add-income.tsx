import { useCallback, useEffect, useMemo, useState } from 'react';

import { MoneyEntryForm, type MoneyEntryValue } from '@/components/money-entry-form';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { createIncome } from '@/features/incomes/repository';
import { INCOME_CATEGORIES } from '@/features/incomes/types';
import { useAuthStore } from '@/store/auth-store';
import { palette } from '@/theme/palette';

/**
 * Экран добавления дохода.
 *
 * Источники дохода пользователь ведёт сам — на экране категорий (Профиль →
 * Настройки), как и расходные категории. Пока своих источников нет, показываем
 * привычный список из кода: иначе у тех, кто в настройки не заходил, форма
 * осталась бы без выбора. «Другое» при этом сохраняется: не каждый доход
 * хочется описывать подробно.
 */
/**
 * «Другое» показываем всегда.
 *
 * Даже когда свои источники заведены: не каждый доход хочется описывать
 * подробно, и заводить ради разовой мелочи источник в настройках — лишний шаг.
 */
const OTHER_SOURCE = { key: 'other', name: 'Другое', icon: '➕' };

export default function AddIncomeScreen() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const [sources, setSources] = useState<Category[]>([]);
  const [isLoadingSources, setIsLoadingSources] = useState(true);

  useEffect(() => {
    if (!uid) return;

    return subscribeToCategories(uid, (items) => {
      setSources(items.filter((item) => item.kind === 'income'));
      setIsLoadingSources(false);
    });
  }, [uid]);

  const categories = useMemo(() => {
    // Своих источников нет — показываем привычный список из кода: иначе у тех,
    // кто в настройки не заходил, форма осталась бы без выбора.
    if (sources.length === 0) {
      return INCOME_CATEGORIES.map((item) => ({ id: item.key, name: item.name, icon: item.icon }));
    }

    const own = sources.map((item) => ({ id: item.id, name: item.name, icon: item.icon }));
    const hasOther = sources.some(
      (item) => item.name.toLowerCase() === OTHER_SOURCE.name.toLowerCase(),
    );

    return hasOther
      ? own
      : [...own, { id: OTHER_SOURCE.key, name: OTHER_SOURCE.name, icon: OTHER_SOURCE.icon }];
  }, [sources]);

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
      emptyCategoriesHint="Список источников дохода пуст."
      commentPlaceholder="Например, зарплата за октябрь"
      saveLabel="Сохранить доход"
      accentColor={palette.success}
      onAccentColor={palette.card}
      allowCustomCategory
      onSubmit={handleSubmit}
    />
  );
}
