import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { TextField } from '@/components/text-field';
import { StepLabel, StepShell } from '@/features/onboarding/steps/shared';
import { DEFAULT_CATEGORIES } from '@/features/finance/model';
import type { CategoryDraft } from '@/features/onboarding/types';
import { LIMITS } from '@/lib/limits';
import { radius, spacing, useTheme } from '@/theme';

const CUSTOM_ICON = '📦';

type StepCategoriesProps = {
  categories: CategoryDraft[];
  onChange: (categories: CategoryDraft[]) => void;
};

/**
 * Шаг 4: категории расходов. Стандартный набор отмечен заранее — в большинстве
 * случаев его достаточно, но можно снять лишнее и добавить свои.
 */
export function StepCategories({ categories, onChange }: StepCategoriesProps) {
  const theme = useTheme();
  const [customName, setCustomName] = useState('');

  const customCategories = categories.filter((category) => category.isCustom);

  function isPresetSelected(name: string): boolean {
    return categories.some((category) => !category.isCustom && category.name === name);
  }

  function togglePreset(name: string, icon: string) {
    if (isPresetSelected(name)) {
      onChange(categories.filter((category) => category.isCustom || category.name !== name));
      return;
    }
    onChange([...categories, { name, icon, isCustom: false }]);
  }

  function addCustom() {
    const name = customName.trim();
    if (!name) return;

    const alreadyExists = categories.some(
      (category) => category.name.toLowerCase() === name.toLowerCase(),
    );
    if (!alreadyExists) {
      onChange([...categories, { name, icon: CUSTOM_ICON, isCustom: true }]);
    }
    setCustomName('');
  }

  function removeCustom(name: string) {
    onChange(categories.filter((category) => !(category.isCustom && category.name === name)));
  }

  return (
    <StepShell
      title="Категории расходов"
      subtitle="Отметьте нужные — на них сразу можно будет разносить траты.">
      <View style={styles.group}>
        <StepLabel>Стандартный набор</StepLabel>
        <View style={styles.chips}>
          {DEFAULT_CATEGORIES.map((category) => (
            <Chip
              key={category.name}
              label={`${category.icon} ${category.name}`}
              selected={isPresetSelected(category.name)}
              onPress={() => togglePreset(category.name, category.icon)}
            />
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <StepLabel>Свои категории</StepLabel>

        {customCategories.length > 0 ? (
          <View style={styles.chips}>
            {customCategories.map((category) => (
              <Pressable
                key={category.name}
                accessibilityRole="button"
                onPress={() => removeCustom(category.name)}
                style={({ pressed }) => [
                  styles.customChip,
                  {
                    backgroundColor: theme.primary,
                    borderColor: theme.primary,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}>
                <Text style={[styles.customChipText, { color: theme.onPrimary }]}>
                  {category.icon} {category.name} ✕
                </Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Text style={[styles.empty, { color: theme.textMuted }]}>
            Своих пока нет — можно добавить ниже.
          </Text>
        )}

        <View style={styles.addRow}>
          <View style={styles.addField}>
            <TextField
              label="Новая категория"
              value={customName}
              onChangeText={setCustomName}
              placeholder="Например, Спорт"
              maxLength={LIMITS.categoryName}
              returnKeyType="done"
              onSubmitEditing={addCustom}
            />
          </View>
          <Button
            label="Добавить"
            variant="outline"
            onPress={addCustom}
            style={styles.addButton}
          />
        </View>
      </View>
    </StepShell>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  customChip: {
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  customChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  empty: {
    fontSize: 13,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  addField: {
    flex: 1,
  },
  addButton: {
    height: 50,
  },
});
