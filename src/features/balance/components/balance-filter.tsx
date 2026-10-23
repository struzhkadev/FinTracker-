import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTranslation, type TranslationKey } from '@/i18n';
import { palette, radii } from '@/theme/palette';

import type { CategoryOption, FilterKind } from '../logic';

type BalanceFilterProps = {
  kind: FilterKind;
  onKindChange: (kind: FilterKind) => void;
  categories: CategoryOption[];
  category: string | null;
  onCategoryChange: (key: string | null) => void;
};

const KIND_OPTIONS: { value: FilterKind; labelKey: TranslationKey }[] = [
  { value: 'all', labelKey: 'balance.filter.all' },
  { value: 'income', labelKey: 'balance.filter.income' },
  { value: 'expense', labelKey: 'balance.filter.expense' },
];

/**
 * Фильтр ленты: сначала направление операции, затем категории.
 *
 * Категории приходят из самих операций выбранного месяца — в списке нет тех,
 * по которым в этом месяце ничего не было. Повторное нажатие на категорию
 * снимает фильтр.
 */
export function BalanceFilter({
  kind,
  onKindChange,
  categories,
  category,
  onCategoryChange,
}: BalanceFilterProps) {
  const { t } = useTranslation();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}>
      {KIND_OPTIONS.map((option) => (
        <Chip
          key={option.value}
          label={t(option.labelKey)}
          active={option.value === kind}
          onPress={() => onKindChange(option.value)}
        />
      ))}

      {categories.length > 0 ? <View style={styles.separator} /> : null}

      {categories.map((option) => (
        <Chip
          key={option.key}
          label={`${option.icon} ${option.title}`}
          active={option.key === category}
          onPress={() => onCategoryChange(option.key === category ? null : option.key)}
        />
      ))}
    </ScrollView>
  );
}

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipLabel, active && styles.chipLabelActive]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 8,
    paddingVertical: 2,
    paddingRight: 4,
  },
  chip: {
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: radii.chip,
    backgroundColor: palette.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  chipActive: {
    backgroundColor: palette.accent,
    borderColor: palette.accent,
  },
  chipLabel: {
    color: palette.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  chipLabelActive: {
    color: palette.card,
  },
  separator: {
    width: StyleSheet.hairlineWidth,
    height: 24,
    alignSelf: 'center',
    marginHorizontal: 4,
    backgroundColor: palette.border,
  },
});
