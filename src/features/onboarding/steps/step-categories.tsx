import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { TextField } from '@/components/text-field';
import { StepLabel, StepShell } from '@/features/onboarding/steps/shared';
import { DEFAULT_CATEGORIES } from '@/features/finance/model';
import { useTranslation } from '@/i18n';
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
  const { t } = useTranslation();
  const [customName, setCustomName] = useState('');

  const customCategories = categories.filter((category) => category.isCustom);

  function isPresetSelected(name: string): boolean {
    return categories.some((category) => !category.isCustom && category.name === name);
  }

  function togglePreset(name: string, icon: string, presetKey: string) {
    if (isPresetSelected(name)) {
      onChange(categories.filter((category) => category.isCustom || category.name !== name));
      return;
    }
    onChange([...categories, { name, icon, isCustom: false, presetKey }]);
  }

  function addCustom() {
    const name = customName.trim();
    if (!name) return;

    const alreadyExists = categories.some(
      (category) => category.name.toLowerCase() === name.toLowerCase(),
    );
    if (!alreadyExists) {
      onChange([...categories, { name, icon: CUSTOM_ICON, isCustom: true, presetKey: null }]);
    }
    setCustomName('');
  }

  function removeCustom(name: string) {
    onChange(categories.filter((category) => !(category.isCustom && category.name === name)));
  }

  return (
    <StepShell
      title={t('onboarding.categories.title')}
      subtitle={t('onboarding.categories.subtitle')}>
      <View style={styles.group}>
        <StepLabel>{t('onboarding.categories.presets')}</StepLabel>
        <View style={styles.chips}>
          {DEFAULT_CATEGORIES.map((category) => (
            <Chip
              key={category.name}
              label={`${category.icon} ${t(category.presetKey)}`}
              selected={isPresetSelected(category.name)}
              onPress={() => togglePreset(category.name, category.icon, category.presetKey)}
            />
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <StepLabel>{t('onboarding.categories.custom')}</StepLabel>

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
            {t('onboarding.categories.empty')}
          </Text>
        )}

        <View style={styles.addRow}>
          <View style={styles.addField}>
            <TextField
              label={t('onboarding.categories.newLabel')}
              value={customName}
              onChangeText={setCustomName}
              placeholder={t('onboarding.categories.newPlaceholder')}
              maxLength={LIMITS.categoryName}
              returnKeyType="done"
              onSubmitEditing={addCustom}
            />
          </View>
          <Button
            label={t('onboarding.categories.add')}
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
