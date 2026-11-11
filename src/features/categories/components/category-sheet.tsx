import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Category, CategoryKind } from '@/features/finance/model';
import { useTranslation } from '@/i18n';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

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
  /** Валюта профиля: подписываем поле лимита, чтобы не вводить вслепую. */
  currency: string;
  onClose: () => void;
  onSubmit: (input: CategoryInput) => void;
  onDelete: () => void;
};

/** Шторка категории: добавление, переименование, смена иконки и удаление. */
export function CategorySheet({
  category,
  kind,
  currency,
  onClose,
  onSubmit,
  onDelete,
}: CategorySheetProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(category?.name ?? '');
  const [icon, setIcon] = useState(category?.icon ?? CATEGORY_ICONS[0]);
  const [limit, setLimit] = useState(() =>
    // В поле — только цифры, без разделителей: лимит задаётся целым числом.
    category?.limit ? String(Math.round(category.limit)) : '',
  );
  const [error, setError] = useState<string | null>(null);

  function handleSubmit() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('categorySheet.errorName'));
      return;
    }

    // В поле только цифры, поэтому одно преобразование без разделителей.
    const parsedLimit = limit ? Number.parseInt(limit, 10) : null;

    onSubmit({
      name: trimmed,
      icon,
      isCustom: category?.isCustom ?? true,
      kind: category?.kind ?? kind,
      // Пусто или ноль — значит лимита нет.
      limit: parsedLimit !== null && Number.isFinite(parsedLimit) && parsedLimit > 0
        ? parsedLimit
        : null,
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
            placeholderTextColor={design.muted}
            style={styles.input}
            maxLength={40}
            autoFocus={!category}
          />

          {/* Лимит нужен только расходным категориям: у источников дохода его нет. */}
          {kind === 'expense' ? (
            <>
              <Text style={styles.label}>{t('categorySheet.limit')}</Text>
              <View style={styles.limitRow}>
                <TextInput
                  value={limit}
                  onChangeText={(text) => {
                    // Только цифры: буквы и знаки в лимите — это ошибка ввода.
                    setLimit(text.replace(/[^\d]/g, ''));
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
    gap: 10,
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: '#F5F8FE',
    ...cardShadow,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginTop: 10,
    borderRadius: 2,
    backgroundColor: design.border,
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
  /** Поле лимита с валютой справа. */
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
