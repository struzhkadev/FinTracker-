import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { MessageDialog } from '@/components/message-dialog';
import { CategorySheet, type CategoryInput } from '@/features/categories/components/category-sheet';
import {
  createCategory,
  deleteCategory,
  subscribeToCategories,
  updateCategory,
} from '@/features/finance/collections';
import type { Category, CategoryKind } from '@/features/finance/model';
import { CATEGORY_LABELS, SUBSCRIPTION_CATEGORIES } from '@/features/subscriptions/logic';
import { presetLabel, useTranslation } from '@/i18n';
import { goBackOrHome } from '@/lib/navigation';
import { useAuthStore } from '@/store/auth-store';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

/**
 * Вкладки экрана. «Подписки» — не вид категории в документе, а справочник:
 * категории подписок заданы приложением (развлечения, софт, здоровье, другое),
 * поэтому в этой вкладке список только для чтения — без правки и удаления.
 */
type Tab = CategoryKind | 'subscriptions';

const TABS: { value: Tab; labelKey: 'categories.kind.expense' | 'categories.kind.income' | 'categories.tab.subscriptions' }[] = [
  { value: 'income', labelKey: 'categories.kind.income' },
  { value: 'expense', labelKey: 'categories.kind.expense' },
  { value: 'subscriptions', labelKey: 'categories.tab.subscriptions' },
];

/**
 * Экран «Настройка категорий» по макету: возврат, заголовок, вкладки и одна
 * карточка со списком.
 *
 * Оба списка — одна коллекция `users/{uid}/categories` с пометкой вида. Строку
 * можно нажать и отредактировать (там же задаётся лимит месяца), «−» удаляет
 * категорию с подтверждением, «Добавить новую» открывает форму.
 *
 * Удаление и переименование безопасны: и расход, и доход хранят название
 * категории у себя, поэтому история записей не меняется задним числом.
 */
export default function CategoriesScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [tab, setTab] = useState<Tab>('expense');
  /** null — открыта форма новой категории. */
  const [editing, setEditing] = useState<Category | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  useEffect(() => {
    if (!uid) return;
    return subscribeToCategories(uid, setCategories);
  }, [uid]);

  const isSubscriptionTab = tab === 'subscriptions';

  const visible = useMemo(
    () => (isSubscriptionTab ? [] : categories.filter((item) => item.kind === tab)),
    [categories, tab, isSubscriptionTab],
  );

  /** Ошибка сохранения — своим диалогом, а не системным окном. */
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  /** Категория, удаление которой подтверждаем. */
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);

  function reportFailure(cause: unknown, action: string) {
    const message = cause instanceof Error ? cause.message : String(cause);
    setError({ title: t('categories.failed', { action }), message });
  }

  function closeSheet() {
    setIsSheetOpen(false);
    setEditing(null);
  }

  function handleSubmit(input: CategoryInput) {
    if (!uid) return;

    const request = editing
      ? updateCategory(uid, editing.id, {
          name: input.name,
          icon: input.icon,
          limit: input.limit,
          presetKey: input.presetKey,
        })
      : createCategory(uid, input);

    void request.catch((cause: unknown) => reportFailure(cause, t('categories.action.save')));
    closeSheet();
  }

  function handleDelete() {
    if (!editing) return;

    setPendingDelete(editing);
  }

  function performDelete(category: Category) {
    setPendingDelete(null);
    if (!uid) return;

    void deleteCategory(uid, category.id).catch((cause: unknown) =>
      reportFailure(cause, t('categories.action.delete')),
    );
    closeSheet();
  }

  return (
    <SafeAreaView style={styles.flex} edges={['top']}>
      <View style={styles.header}>
        <BackButton onPress={() => goBackOrHome(router)} label={t('common.backA11y')} />
        <Text style={styles.title} numberOfLines={2}>
          {t('profile.section.categories')}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}>
          {TABS.map((item) => {
            const selected = item.value === tab;

            return (
              <Pressable
                key={item.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  setTab(item.value);
                  closeSheet();
                }}
                style={({ pressed }) => [
                  styles.chip,
                  selected && styles.chipActive,
                  pressed && styles.pressed,
                ]}>
                <Text style={[styles.chipLabel, selected && styles.chipLabelActive]}>
                  {t(item.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.card}>
          {isSubscriptionTab
            ? SUBSCRIPTION_CATEGORIES.map((value, index) => (
                <View key={value}>
                  {index > 0 ? <View style={styles.divider} /> : null}
                  <View style={styles.row}>
                    <Text style={styles.rowLabel} numberOfLines={1}>
                      {t(CATEGORY_LABELS[value])}
                    </Text>
                  </View>
                </View>
              ))
            : visible.map((category, index) => {
                const label = presetLabel(category.presetKey, category.name, t);

                return (
                  <View key={category.id}>
                    {index > 0 ? <View style={styles.divider} /> : null}

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('categories.editA11y', { name: label })}
                      onPress={() => {
                        setEditing(category);
                        setIsSheetOpen(true);
                      }}
                      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                      <Text style={styles.rowLabel} numberOfLines={1}>
                        {label}
                      </Text>

                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('categories.deleteA11y', { name: label })}
                        onPress={() => setPendingDelete(category)}
                        hitSlop={10}
                        style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
                        <Feather name="minus" size={20} color={design.ink} />
                      </Pressable>
                    </Pressable>
                  </View>
                );
              })}

          {/* В справочнике подписок добавлять нечего — категории заданы приложением. */}
          {isSubscriptionTab ? null : (
            <>
              {visible.length > 0 ? <View style={styles.divider} /> : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('categories.addNew')}
                onPress={() => {
                  setEditing(null);
                  setIsSheetOpen(true);
                }}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                <Text style={styles.addLabel}>{t('categories.addNew')}</Text>
                <Feather name="plus" size={20} color={design.ink} />
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>

      {isSheetOpen ? (
        <CategorySheet
          category={editing}
          kind={tab === 'income' ? 'income' : 'expense'}
          onClose={closeSheet}
          onSubmit={handleSubmit}
          onDelete={handleDelete}
        />
      ) : null}

      <ConfirmDialog
        visible={pendingDelete !== null}
        title={t('categories.deleteTitle')}
        message={
          pendingDelete
            ? t('categories.deleteText', {
                name: presetLabel(pendingDelete.presetKey, pendingDelete.name, t),
              })
            : ''
        }
        confirmLabel={t('categories.deleteConfirm')}
        cancelLabel={t('categories.deleteKeep')}
        destructive
        onConfirm={() => {
          if (pendingDelete) performDelete(pendingDelete);
        }}
        onCancel={() => setPendingDelete(null)}
      />

      <MessageDialog
        visible={error !== null}
        title={error?.title ?? ''}
        message={error?.message ?? ''}
        onClose={() => setError(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 16,
  },
  title: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 28,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 16,
    gap: 16,
  },
  chips: {
    gap: 8,
  },
  chip: {
    height: 38,
    paddingHorizontal: 18,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.surface,
    shadowColor: design.card,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  chipActive: {
    shadowOpacity: 0.16,
  },
  chipLabel: {
    color: '#6A80B0',
    fontFamily: fonts.semibold,
    fontSize: 13.5,
  },
  chipLabelActive: {
    color: design.card,
    fontFamily: fonts.bold,
  },
  pressed: {
    opacity: 0.7,
  },
  card: {
    borderRadius: 16,
    backgroundColor: design.surface,
    overflow: 'hidden',
    shadowColor: design.card,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: design.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 42,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  rowLabel: {
    flex: 1,
    color: '#1E3A6B',
    fontFamily: fonts.semibold,
    fontSize: 14.5,
  },
  addLabel: {
    flex: 1,
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 14.5,
  },
  action: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
