import { useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { useTranslation } from '@/i18n';

import {
  CATEGORY_OPTIONS,
  SORT_OPTIONS,
  type CategoryFilter,
  type SortMode,
} from '../logic';
import { palette, radii } from '../palette';
import { CheckIcon, ChevronDownIcon, SlidersIcon } from './icons';

/** Ширина меню фиксирована: по ней считаем позицию, чтобы оно не уезжало за экран. */
const MENU_WIDTH = 236;

type CategoryFilterRowProps = {
  category: CategoryFilter;
  onCategoryChange: (value: CategoryFilter) => void;
  sort: SortMode;
  onSortChange: (value: SortMode) => void;
};

/**
 * Фильтр и сортировка: чипсы категорий в горизонтальном скролле и отдельная
 * строка с кнопкой «Сортировка» — как в референсе, где она вынесена под чипсы.
 */
export function CategoryFilterRow({
  category,
  onCategoryChange,
  sort,
  onSortChange,
}: CategoryFilterRowProps) {
  const { t } = useTranslation();
  const { width: windowWidth } = useWindowDimensions();
  const buttonRef = useRef<View>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);

  function openMenu() {
    // Координаты берём у самой кнопки: строка смещается из-за безопасной зоны
    // и высоты шапки, поэтому «на глаз» позицию не задать.
    buttonRef.current?.measureInWindow((x, y, width, height) => {
      const left = Math.max(12, Math.min(x + width - MENU_WIDTH, windowWidth - MENU_WIDTH - 12));
      setMenuPosition({ top: y + height + 8, left });
    });
  }

  function closeMenu() {
    setMenuPosition(null);
  }

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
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

      <View style={styles.sortRow}>
        <View ref={buttonRef} collapsable={false}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('subscriptions.sort')}
            onPress={openMenu}
            style={({ pressed }) => [styles.sortButton, pressed && styles.pressed]}>
            <SlidersIcon size={15} color={palette.accent} />
            <Text style={styles.sortLabel}>{t('subscriptions.sort')}</Text>
            <ChevronDownIcon size={15} color={palette.accent} />
          </Pressable>
        </View>
      </View>

      {menuPosition ? (
        <Modal transparent visible animationType="fade" onRequestClose={closeMenu}>
          <View style={styles.modalRoot}>
            {/* Тап по затемнению закрывает меню: отдельного «Отмена» не нужно. */}
            <Pressable
              style={StyleSheet.absoluteFill}
              accessibilityRole="button"
              accessibilityLabel={t('subscriptions.sortClose')}
              onPress={closeMenu}
            />

            <View style={[styles.menu, { top: menuPosition.top, left: menuPosition.left }]}>
              {SORT_OPTIONS.map((option) => {
                const isActive = option.mode === sort;
                return (
                  <Pressable
                    key={option.mode}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isActive }}
                    onPress={() => {
                      onSortChange(option.mode);
                      closeMenu();
                    }}
                    style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}>
                    <View style={styles.menuMark}>
                      {isActive ? <CheckIcon size={15} color={palette.accent} /> : null}
                    </View>
                    <Text style={[styles.menuLabel, isActive && styles.menuLabelActive]}>
                      {t(option.labelKey)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  chips: {
    gap: 8,
    paddingRight: 4,
  },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.card,
  },
  chipActive: {
    backgroundColor: palette.accent,
    borderColor: palette.accent,
  },
  chipLabel: {
    color: palette.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  chipLabelActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.75,
  },
  sortRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: radii.button,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.card,
  },
  sortLabel: {
    color: palette.accent,
    fontSize: 13,
    fontWeight: '600',
  },
  modalRoot: {
    flex: 1,
  },
  menu: {
    position: 'absolute',
    width: MENU_WIDTH,
    paddingVertical: 6,
    borderRadius: radii.button,
    backgroundColor: palette.card,
    borderWidth: 1,
    borderColor: palette.border,
    shadowColor: palette.shadow,
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  menuItemPressed: {
    backgroundColor: palette.background,
  },
  menuMark: {
    width: 18,
    alignItems: 'flex-start',
  },
  menuLabel: {
    flex: 1,
    color: palette.text,
    fontSize: 14,
  },
  menuLabelActive: {
    color: palette.accent,
    fontWeight: '600',
  },
});
