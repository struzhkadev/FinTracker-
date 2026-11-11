import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { useTranslation } from '@/i18n';
import { chipShadow, palette, radii, softShadow } from '@/theme/palette';

import { CATEGORY_OPTIONS, type CategoryFilter } from '../logic';

type CategoryFilterRowProps = {
  category: CategoryFilter;
  onCategoryChange: (value: CategoryFilter) => void;
  /**
   * Горизонтальные поля экрана. Строка выходит за них на ту же величину и
   * возвращает их внутренним отступом — поэтому последний чипс уходит за край
   * экрана, как в макете, а не обрезается полем списка.
   */
  inset?: number;
};

/**
 * Чипсы категорий из макета: белые пилюли с мягкой тенью и тёмно-синей подписью.
 * Строка не переносится, а прокручивается по горизонтали — так в макете
 * последняя категория уходит за край экрана.
 *
 * Выбранный чипс по макету тоже белый, поэтому он выделен не заливкой, а
 * тенью, толщиной шрифта и цветом подписи. Это единственное место, где мы
 * усилили макет: без нажатого состояния фильтр нечитаем.
 */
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
    // Запас под тень: иначе горизонтальный ScrollView обрезает её снизу
    // и чипс выглядит как срезанный овал.
    paddingVertical: 8,
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 15,
    borderRadius: radii.chip,
    backgroundColor: palette.card,
    ...softShadow,
  },
  chipActive: {
    ...chipShadow,
  },
  chipLabel: {
    color: '#6A80B0',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  chipLabelActive: {
    color: palette.navy,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.75,
  },
});
