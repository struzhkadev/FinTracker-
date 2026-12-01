import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import type { Category, CategoryKind } from '@/features/finance/model';
import { presetLabel, useTranslation } from '@/i18n';
import { formatAmount, sanitizeIntegerInput } from '@/lib/format';
import { LIMITS } from '@/lib/limits';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

export const CATEGORY_ICONS = [
  '🍽',
  '🛒',
  '☕',
  '🚌',
  '🚕',
  '🏠',
  '💡',
  '💊',
  '📱',
  '👕',
  '🎬',
  '🎮',
  '✈️',
  '🎁',
  '📚',
  '🏋️',
  '🐾',
  '🍺',
  '💳',
  '🔧',
  '🎓',
  '💄',
  '🧾',
  '📦',
  '💼',
  '➕',
  '📈',
  '💻',
  '🏦',
] as const;

export type CategoryInput = {
  name: string;
  icon: string;
  isCustom: boolean;
  kind: CategoryKind;
  limit: number | null;
  presetKey: string | null;
};

type CategorySheetProps = {
  category: Category | null;
  kind: CategoryKind;
  currency: string;
  onClose: () => void;
  onSubmit: (input: CategoryInput) => void;
  onDelete: () => void;
};

export function CategorySheet({
  category,
  kind,
  currency,
  onClose,
  onSubmit,
  onDelete,
}: CategorySheetProps) {
  const { t, language } = useTranslation();
  const effectiveKind = category?.kind ?? kind;
  const initialDisplayName = category
    ? presetLabel(category.presetKey, category.name, t)
    : '';
  const [name, setName] = useState(initialDisplayName);
  const [icon, setIcon] = useState(category?.icon ?? CATEGORY_ICONS[0]);
  const [limit, setLimit] = useState(() =>
    category?.limit ? String(Math.round(category.limit)) : '',
  );
  const [error, setError] = useState<string | null>(null);

  function handleSubmit() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('categorySheet.errorName'));
      return;
    }

    const parsedLimit =
      effectiveKind === 'expense' && limit ? Number.parseInt(limit, 10) : null;
    if (parsedLimit !== null && parsedLimit > LIMITS.moneyAmount) {
      setError(
        t('entry.errorAmountTooBig', { amount: formatAmount(LIMITS.moneyAmount, language) }),
      );
      return;
    }

    const keptOriginalName =
      Boolean(category) &&
      (trimmed === initialDisplayName || trimmed === category?.name);

    onSubmit({
      name: trimmed,
      icon,
      isCustom: category?.isCustom ?? true,
      kind: effectiveKind,
      limit:
        parsedLimit !== null && Number.isFinite(parsedLimit) && parsedLimit > 0
          ? parsedLimit
          : null,
      // Clear presetKey on rename so i18n stops overriding the user's custom label.
      presetKey: keptOriginalName ? (category?.presetKey ?? null) : null,
    });
  }

  return (
    <BottomSheet onClose={onClose} sheetStyle={styles.sheet}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={false}>
        <Text style={styles.title}>
          {category ? t('categorySheet.title.edit') : t('categorySheet.title.new')}
        </Text>

        <TextInput
          value={name}
          onChangeText={(text) => {
            setName(text);
            setError(null);
          }}
          placeholder={t('categorySheet.namePlaceholder')}
          placeholderTextColor={design.muted}
          style={styles.input}
          maxLength={LIMITS.categoryName}
          autoFocus={!category}
        />

        {effectiveKind === 'expense' ? (
          <>
            <Text style={styles.label}>{t('categorySheet.limit')}</Text>
            <View style={styles.limitRow}>
              <TextInput
                value={limit}
                onChangeText={(text) => {
                  setLimit(sanitizeIntegerInput(text));
                  setError(null);
                }}
                placeholder={t('categorySheet.limitPlaceholder')}
                placeholderTextColor={design.muted}
                keyboardType="number-pad"
                maxLength={9}
                style={[styles.input, styles.limitInput]}
              />
              <Text style={styles.limitCurrency}>{currency}</Text>
            </View>
          </>
        ) : null}

        <Text style={styles.label}>{t('categorySheet.icon')}</Text>
        <View style={styles.icons}>
          {CATEGORY_ICONS.map((item) => {
            const selected = item === icon;
            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setIcon(item)}
                style={[styles.icon, selected && styles.iconSelected]}>
                <Text style={styles.iconText}>{item}</Text>
              </Pressable>
            );
          })}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [styles.action, styles.cancel, pressed && styles.pressed]}>
            <Text style={styles.cancelLabel}>{t('common.cancel')}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={handleSubmit}
            style={({ pressed }) => [styles.action, styles.save, pressed && styles.pressed]}>
            <Text style={styles.saveLabel}>{t('common.save')}</Text>
          </Pressable>
        </View>

        {category ? (
          <Pressable
            accessibilityRole="button"
            onPress={onDelete}
            style={({ pressed }) => [styles.delete, pressed && styles.pressed]}>
            <Text style={styles.deleteLabel}>{t('categorySheet.delete')}</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    paddingHorizontal: 0,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },
  content: {
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 4,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 20,
    marginBottom: 2,
  },
  input: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: design.surface,
    borderWidth: 1,
    borderColor: design.border,
    color: design.ink,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  limitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  limitInput: {
    flex: 1,
  },
  limitCurrency: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  label: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  icons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  icon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: design.surface,
    borderWidth: 1,
    borderColor: design.border,
  },
  iconSelected: {
    backgroundColor: design.tile,
    borderColor: design.card,
  },
  iconText: {
    fontSize: 20,
  },
  error: {
    color: design.red,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  action: {
    flex: 1,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  cancel: {
    backgroundColor: design.tile,
  },
  save: {
    backgroundColor: design.card,
  },
  pressed: {
    opacity: 0.85,
  },
  cancelLabel: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  saveLabel: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  delete: {
    alignSelf: 'stretch',
    height: 50,
    marginTop: 4,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.red,
  },
  deleteLabel: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
});
