import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { MessageDialog } from '@/components/message-dialog';
import { EmptyState } from '@/components/empty-state';
import { CategorySheet, type CategoryInput } from '@/features/categories/components/category-sheet';
import {
  createCategory,
  deleteCategory,
  subscribeToCategories,
  updateCategory,
} from '@/features/finance/collections';
import { DEFAULT_CATEGORIES, type Category, type CategoryKind } from '@/features/finance/model';
import { INCOME_CATEGORIES } from '@/features/incomes/types';
import { presetLabel, useTranslation, type TranslationKey } from '@/i18n';
import { goBackOrHome } from '@/lib/navigation';
import { useAuthStore } from '@/store/auth-store';
import { palette, radii, softShadow } from '@/theme/palette';

const KINDS: {
  value: CategoryKind;
  labelKey: TranslationKey;
  titleKey: TranslationKey;
  emptyKey: TranslationKey;
  addKey: TranslationKey;
}[] = [
  {
    value: 'expense',
    labelKey: 'categories.kind.expense',
    titleKey: 'categories.section.expense',
    emptyKey: 'categories.emptyExpense',
    addKey: 'categories.addExpense',
  },
  {
    value: 'income',
    labelKey: 'categories.kind.income',
    titleKey: 'categories.section.income',
    emptyKey: 'categories.emptyIncome',
    addKey: 'categories.addIncome',
  },
];

type Suggested = { name: string; icon: string; presetKey: TranslationKey };

/**
 * Управление категориями: отдельно расходные, отдельно источники дохода.
 *
 * Оба списка — одна коллекция `users/{uid}/categories` с пометкой вида, поэтому
 * правила Firestore описываются один раз. Наборы из онбординга и из кода — лишь
 * стартовая подсказка: дальше пользователь ведёт списки сам.
 *
 * Удаление и переименование безопасны: и расход, и доход хранят название
 * категории у себя, поэтому история записей не меняется задним числом.
 */
export default function CategoriesScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [kind, setKind] = useState<CategoryKind>('expense');
  /** null — открыта форма новой категории. */
  const [editing, setEditing] = useState<Category | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  useEffect(() => {
    if (!uid) return;
    return subscribeToCategories(uid, setCategories);
  }, [uid]);

  const active = KINDS.find((item) => item.value === kind) ?? KINDS[0];
  const visible = useMemo(
    () => categories.filter((item) => item.kind === kind),
    [categories, kind],
  );

  // Предлагаем только то, чего у пользователя ещё нет в этом списке.
  const suggested = useMemo<Suggested[]>(() => {
    const defaults: Suggested[] =
      kind === 'income'
        ? INCOME_CATEGORIES.map((item) => ({
            name: item.name,
            icon: item.icon,
            // В записи дохода ключ источника хранится как `income.salary`,
            // поэтому у пресета категории он собрается так же.
            presetKey: `income.${item.key}` as TranslationKey,
          }))
        : DEFAULT_CATEGORIES.map((item) => ({
            name: item.name,
            icon: item.icon,
            presetKey: item.presetKey,
          }));

    return defaults.filter(
      (item) => !categories.some((category) => category.kind === kind && category.name === item.name),
    );
  }, [categories, kind]);

  /** Ошибка сохранения — своим диалогом, а не системным окном. */
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  /** Категория, удаление которой подтверждаем. */
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);

  function reportFailure(cause: unknown, action: string) {
    const message = cause instanceof Error ? cause.message : String(cause);
    setError({ title: t('categories.failed', { action }), message });
  }

  function addSuggested(item: Suggested) {
    if (!uid) return;

    // Подтверждения сервера не ждём: офлайн запись уходит в локальную очередь,
    // а категория появляется в списке сразу — по локальному кэшу.
    void createCategory(uid, { ...item, isCustom: false, kind, limit: null }).catch(
      (cause: unknown) => reportFailure(cause, t('categories.action.add')),
    );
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
    if (!uid || !editing) return;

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
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => goBackOrHome(router)}
          style={styles.back}>
          <Text style={styles.backText}>{t('common.back')}</Text>
        </Pressable>
        <Text style={styles.title}>{t('categories.title')}</Text>
      </View>

      <View style={styles.switcher}>
        {KINDS.map((item) => {
          const selected = item.value === kind;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                setKind(item.value);
                closeSheet();
              }}
              style={[styles.switchChip, selected && styles.switchChipActive]}>
              <Text style={[styles.switchLabel, selected && styles.switchLabelActive]}>
                {t(item.labelKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>{t(active.titleKey)}</Text>

        {visible.length > 0 ? (
          <View style={styles.card}>
            {visible.map((category, index) => {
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
                  style={styles.row}>
                  <Text style={styles.rowIcon}>{category.icon}</Text>
                  <Text style={styles.rowLabel} numberOfLines={1}>
                    {label}
                  </Text>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              </View>
              );
            })}
          </View>
        ) : (
          <EmptyState
            title={t(active.emptyKey)}
            description={t('categories.emptyHint')}
          />
        )}

        {suggested.length > 0 ? (
          <View style={styles.group}>
            <Text style={styles.groupTitle}>{t('categories.suggested')}</Text>
            <View style={styles.chips}>
              {suggested.map((item) => {
                const label = presetLabel(item.presetKey, item.name, t);

                return (
                  <Pressable
                    key={item.name}
                    accessibilityRole="button"
                    accessibilityLabel={t('categories.addSuggestedA11y', { name: label })}
                    onPress={() => addSuggested(item)}
                    style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}>
                    <Text style={styles.chipText}>
                      {item.icon} {label}
                    </Text>
                    <Text style={styles.chipPlus}>+</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setEditing(null);
            setIsSheetOpen(true);
          }}
          style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}>
          <Text style={styles.addLabel}>{t(active.addKey)}</Text>
        </Pressable>
      </ScrollView>

      {isSheetOpen ? (
        <CategorySheet
          category={editing}
          kind={kind}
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
  safeArea: {
    flex: 1,
    backgroundColor: palette.background,
  },
  header: {
    gap: 4,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  back: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  backText: {
    color: palette.accent,
    fontSize: 15,
    fontWeight: '600',
  },
  title: {
    color: palette.text,
    fontSize: 24,
    fontWeight: '700',
  },
  switcher: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  switchChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radii.chip,
    backgroundColor: palette.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  switchChipActive: {
    backgroundColor: palette.accent,
    borderColor: palette.accent,
  },
  switchLabel: {
    color: palette.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  switchLabelActive: {
    color: palette.card,
  },
  content: {
    gap: 16,
    padding: 16,
    paddingBottom: 32,
  },
  sectionTitle: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '600',
  },
  card: {
    borderRadius: radii.card,
    backgroundColor: palette.card,
    overflow: 'hidden',
    ...softShadow,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 56,
    backgroundColor: palette.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  rowIcon: {
    fontSize: 20,
  },
  rowLabel: {
    flex: 1,
    color: palette.text,
    fontSize: 15,
  },
  chevron: {
    color: palette.textMuted,
    fontSize: 20,
    fontWeight: '600',
  },
  group: {
    gap: 10,
  },
  groupTitle: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.chip,
    backgroundColor: palette.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  chipPressed: {
    opacity: 0.7,
  },
  chipText: {
    color: palette.text,
    fontSize: 14,
  },
  chipPlus: {
    color: palette.accent,
    fontSize: 16,
    fontWeight: '700',
  },
  addButton: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    backgroundColor: palette.accent,
    ...softShadow,
  },
  addButtonPressed: {
    opacity: 0.85,
  },
  addLabel: {
    color: palette.card,
    fontSize: 16,
    fontWeight: '600',
  },
});
