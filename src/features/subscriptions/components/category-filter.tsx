import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { useTranslation } from '@/i18n';
import { chipShadow, design, radii, softShadow } from '@/theme/design';
import { fonts } from '@/theme/fonts';

import { CATEGORY_OPTIONS, type CategoryFilter } from '../logic';

type CategoryFilterRowProps = {
  category: CategoryFilter;
  onCategoryChange: (value: CategoryFilter) => void;
  inset?: number;
};

export function CategoryFilterRow({
  category,
  onCategoryChange,
  inset = 0,
}: CategoryFilterRowProps) {
  const { t } = useTranslation();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -inset, flexGrow: 0 }}
      contentContainerStyle={[styles.chips, { paddingHorizontal: inset }]}>
      {CATEGORY_OPTIONS.map((option) => {
        const isActive = option.value === category;

        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            onPress={() => onCategoryChange(option.value)}
            style={({ pressed }) => [
              styles.chip,
              isActive && styles.chipActive,
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>
              {t(option.labelKey)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chips: {
    gap: 10,
    paddingVertical: 8,
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 15,
    borderRadius: radii.chip,
    backgroundColor: design.surface,
    ...softShadow,
  },
  chipActive: {
    ...chipShadow,
  },
  chipLabel: {
    color: design.navyMuted,
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
  },
  chipLabelActive: {
    color: design.card,
    fontFamily: fonts.bold,
  },
  pressed: {
    opacity: 0.75,
  },
});
