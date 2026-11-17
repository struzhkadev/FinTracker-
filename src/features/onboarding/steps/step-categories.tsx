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
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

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
                accessibilityLabel={`${category.icon} ${category.name}`}
                onPress={() => removeCustom(category.name)}
                style={({ pressed }) => [styles.customChip, pressed && styles.pressed]}>
                <Text style={styles.customChipText}>
                  {category.icon} {category.name} ✕
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.addRow}>
          <TextField
            label={t('onboarding.categories.newLabel')}
            value={customName}
            onChangeText={setCustomName}
            placeholder={t('onboarding.categories.newPlaceholder')}
            maxLength={LIMITS.categoryName}
            returnKeyType="done"
            onSubmitEditing={addCustom}
          />
          <Button label={t('onboarding.categories.add')} variant="outline" onPress={addCustom} />
        </View>
      </View>
    </StepShell>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  customChip: {
    height: 38,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: design.card,
    backgroundColor: design.card,
  },
  customChipText: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  pressed: {
    opacity: 0.85,
  },
  addRow: {
    gap: 10,
    marginTop: 4,
  },
});
