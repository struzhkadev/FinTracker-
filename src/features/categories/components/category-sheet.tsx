import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import type { Category, CategoryKind } from '@/features/finance/model';
import { useTranslation } from '@/i18n';
import { formatAmount, parseAmount } from '@/lib/format';
import { palette, radii, softShadow } from '@/theme/palette';

/**
 * Набор иконок для категорий.
 *
 * Все — одиночные эмодзи: правило Firestore ограничивает иконку восемью байтами,
 * а составные вроде «🧑‍💻» (несколько кодовых точек) в этот лимит не влезают.
 */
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
  // Иконки источников дохода: чтобы «Зарплата» и «Другое» было из чего выбрать
  // и при создании своей категории, а не только в готовом списке.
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
  /** Лимит трат в месяц; null — без лимита. */
  limit: number | null;
  /** Ключ перевода пресета; null — у своей категории ключа нет. */
  presetKey: string | null;
};

type CategorySheetProps = {
  /** null — добавляем новую категорию, иначе правим существующую. */
  category: Category | null;
  /** Вид для новой категории: приходит из активного раздела экрана. */
  kind: CategoryKind;
  onClose: () => void;
  onSubmit: (input: CategoryInput) => void;
  onDelete: () => void;
};

/** Шторка категории: добавление, переименование, смена иконки и удаление. */
export function CategorySheet({
  category,
  kind,
  onClose,
  onSubmit,
  onDelete,
}: CategorySheetProps) {
  const { t, language } = useTranslation();
  const [name, setName] = useState(category?.name ?? '');
  const [icon, setIcon] = useState(category?.icon ?? CATEGORY_ICONS[0]);
  const [limit, setLimit] = useState(() =>
    category?.limit ? formatAmount(category.limit, language) : '',
  );
  const [error, setError] = useState<string | null>(null);

  function handleSubmit() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('categorySheet.errorName'));
      return;
    }

    const parsedLimit = parseAmount(limit);

    onSubmit({
      name: trimmed,
      icon,
      isCustom: category?.isCustom ?? true,
      kind: category?.kind ?? kind,
      // Пусто, ноль или мусор — значит лимита нет.
      limit: parsedLimit !== null && parsedLimit > 0 ? parsedLimit : null,
      // Переименованный пресет становится текстом пользователя: иначе перевод
      // продолжал бы подменять введённое им название.
      presetKey: category && trimmed === category.name ? category.presetKey : null,
    });
  }

  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />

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
            placeholderTextColor={palette.textMuted}
            style={styles.input}
            maxLength={40}
            autoFocus={!category}
          />

          {/* Лимит нужен только расходным категориям: у источников дохода его нет. */}
          {kind === 'expense' ? (
            <>
              <Text style={styles.label}>{t('categorySheet.limit')}</Text>
              <TextInput
                value={limit}
                onChangeText={setLimit}
                placeholder={t('categorySheet.limitPlaceholder')}
                placeholderTextColor={palette.textMuted}
                keyboardType="decimal-pad"
                style={styles.input}
              />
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
            <Button
              label={t('common.cancel')}
              variant="outline"
              onPress={onClose}
              style={styles.action}
            />
            <Button label={t('common.save')} onPress={handleSubmit} style={styles.action} />
          </View>

          {category ? (
            <Pressable accessibilityRole="button" onPress={onDelete} style={styles.delete}>
              <Text style={styles.deleteLabel}>{t('categorySheet.delete')}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 28,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: palette.background,
    ...softShadow,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginTop: 10,
    borderRadius: 2,
    backgroundColor: palette.border,
  },
  title: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '700',
  },
  input: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: radii.button,
    backgroundColor: palette.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    color: palette.text,
    fontSize: 16,
  },
  label: {
    color: palette.textMuted,
    fontSize: 13,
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
    borderRadius: radii.button,
    backgroundColor: palette.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  iconSelected: {
    backgroundColor: palette.accentSoft,
    borderColor: palette.accent,
  },
  iconText: {
    fontSize: 20,
  },
  error: {
    color: palette.danger,
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  action: {
    flex: 1,
  },
  delete: {
    alignSelf: 'center',
    paddingVertical: 6,
  },
  deleteLabel: {
    color: palette.danger,
    fontSize: 14,
    fontWeight: '600',
  },
});
