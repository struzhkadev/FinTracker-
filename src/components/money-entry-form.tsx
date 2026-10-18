import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CalendarSheet } from '@/components/calendar-sheet';
import { MessageDialog } from '@/components/message-dialog';
import { formatAmount, formatDayAndMonth, parseMoney } from '@/lib/format';
import { palette, radii, softShadow } from '@/theme/palette';

/**
 * Общая форма ввода суммы — для расходов и доходов.
 *
 * Экраны отличаются только подписями, списком категорий и тем, куда писать
 * результат, поэтому форма одна: дублировать три сотни строк ради двух
 * заголовков смысла нет. Цвет акцента тоже параметр — расходы и доходы
 * должны различаться визуально.
 */

export type MoneyEntryCategory = {
  id: string;
  name: string;
  icon: string;
};

export type MoneyEntryValue = {
  amount: number;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  comment: string;
  date: Date;
};

type MoneyEntryFormProps = {
  title: string;
  amountLabel: string;
  categoryLabel: string;
  categories: MoneyEntryCategory[];
  emptyCategoriesHint: string;
  commentPlaceholder: string;
  saveLabel: string;
  accentColor: string;
  /** Цвет текста поверх акцента: подпись кнопки и выбранной категории. */
  onAccentColor: string;
  /**
   * Разрешить ввести свой источник, которого нет в списке. Нужно доходам:
   * у них список фиксированный, а поводы бывают самые разные.
   */
  allowCustomCategory?: boolean;
  /**
   * Показать ссылку на экран категорий, когда выбирать не из чего. Так расход
   * можно внести, даже если в онбординге категории пропустили.
   */
  allowCategorySetup?: boolean;
  /**
   * Заполнить форму существующей записью — это режим правки. Экраны правки
   * открываются по id и передают сюда то, что прочитали из базы.
   */
  initialValue?: MoneyEntryValue;
  /** Что сделать с заполненной формой. Ошибку форма покажет сама. */
  onSubmit: (value: MoneyEntryValue) => Promise<void>;
};

/** Иконка для своего источника: правила Firestore пускают эмодзи до восьми байт. */
const CUSTOM_CATEGORY_ICON = '➕';
/**
 * Ключ для своего источника — пустой.
 *
 * Так отчёты группируют такие записи по названию, а не сваливают все свои
 * источники в одну строку «custom».
 */
const CUSTOM_CATEGORY_ID = '';

/**
 * Быстрые варианты даты: обычно запись вносят в тот же день, и лишний шаг
 * с календарём только мешает. Для всего остального рядом есть календарь —
 * свой, на JS (см. CalendarSheet).
 */
const DATE_OPTIONS = [
  { key: 'today', label: 'Сегодня', daysAgo: 0 },
  { key: 'yesterday', label: 'Вчера', daysAgo: 1 },
  { key: 'before', label: 'Позавчера', daysAgo: 2 },
] as const;

type DateOptionKey = (typeof DATE_OPTIONS)[number]['key'];

export function MoneyEntryForm({
  title,
  amountLabel,
  categoryLabel,
  categories,
  emptyCategoriesHint,
  commentPlaceholder,
  saveLabel,
  accentColor,
  onAccentColor,
  allowCustomCategory = false,
  allowCategorySetup = false,
  initialValue,
  onSubmit,
}: MoneyEntryFormProps) {
  const router = useRouter();

  const [amount, setAmount] = useState(() =>
    initialValue ? formatAmount(initialValue.amount) : '',
  );
  const [categoryId, setCategoryId] = useState<string | null>(initialValue?.categoryId ?? null);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [comment, setComment] = useState(initialValue?.comment ?? '');
  const [dateKey, setDateKey] = useState<DateOptionKey>('today');
  /** Дата из календаря: если выбрана, она важнее быстрых вариантов. */
  const [customDate, setCustomDate] = useState<Date | null>(initialValue?.date ?? null);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Текст ошибки для модального окна: форма при этом остаётся заполненной. */
  const [saveError, setSaveError] = useState<string | null>(null);

  const parsedAmount = parseMoney(amount);
  const customCategory = useMemo(() => {
    const name = customCategoryName.trim();
    if (!isCustomCategory || !name) return null;

    return { id: CUSTOM_CATEGORY_ID, name, icon: CUSTOM_CATEGORY_ICON };
  }, [isCustomCategory, customCategoryName]);
  const selectedCategory = useMemo(
    () => customCategory ?? categories.find((category) => category.id === categoryId) ?? null,
    [categories, categoryId, customCategory],
  );
  const canSave = parsedAmount !== null && selectedCategory !== null && !isSaving;

  const selectedDate = useMemo(() => {
    if (customDate) return customDate;

    const option = DATE_OPTIONS.find((item) => item.key === dateKey) ?? DATE_OPTIONS[0];
    const today = new Date();
    // Полдень вместо полуночи: при переводе в UTC дата не «уедет» на сутки назад.
    return new Date(today.getFullYear(), today.getMonth(), today.getDate() - option.daysAgo, 12);
  }, [customDate, dateKey]);

  function handleSave() {
    if (!canSave || parsedAmount === null || !selectedCategory) return;

    setIsSaving(true);
    setError(null);

    // Не ждём ответа сервера. Firestore завершает промис setDoc только после
    // подтверждения: без сети запись остаётся в локальной очереди, промис не
    // завершается — и окно висело бы на «Сохраняем…» вечно. Запись уже
    // применена локально, поэтому закрываем форму сразу, а ошибку доступа
    // (если она придёт позже) показываем диалогом.
    void onSubmit({
      amount: parsedAmount,
      categoryId: selectedCategory.id,
      categoryName: selectedCategory.name,
      categoryIcon: selectedCategory.icon,
      comment,
      date: selectedDate,
    }).catch((cause: unknown) => {
      const message = cause instanceof Error ? cause.message : 'Не удалось сохранить запись.';
      setSaveError(message);
    });

    setIsSaving(false);
    router.back();
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.back}>
            <Text style={[styles.backText, { color: accentColor }]}>← Назад</Text>
          </Pressable>
          <Text style={styles.title}>{title}</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <Text style={styles.label}>{amountLabel}</Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="0,00"
              placeholderTextColor={palette.textMuted}
              keyboardType="decimal-pad"
              style={[styles.amountInput, { color: accentColor }]}
              autoFocus
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>{categoryLabel}</Text>

            {categories.length > 0 ? (
              <View style={styles.chips}>
                {categories.map((category) => {
                  const selected = !isCustomCategory && category.id === categoryId;
                  return (
                    <Pressable
                      key={category.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        setIsCustomCategory(false);
                        setCategoryId(category.id);
                      }}
                      style={[
                        styles.chip,
                        { borderColor: palette.border },
                        selected && { backgroundColor: accentColor, borderColor: accentColor },
                      ]}>
                      <Text
                        style={[
                          styles.chipText,
                          selected && { color: onAccentColor },
                        ]}>
                        {category.icon} {category.name}
                      </Text>
                    </Pressable>
                  );
                })}

                {allowCustomCategory ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Свой источник"
                    accessibilityState={{ selected: isCustomCategory }}
                    onPress={() => setIsCustomCategory(true)}
                    style={[
                      styles.chip,
                      { borderColor: palette.border },
                      isCustomCategory && { backgroundColor: accentColor, borderColor: accentColor },
                    ]}>
                    <Text style={[styles.chipText, isCustomCategory && { color: onAccentColor }]}>
                      {CUSTOM_CATEGORY_ICON} Свой
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <View style={styles.emptyCategories}>
                <Text style={styles.hint}>{emptyCategoriesHint}</Text>

                {allowCategorySetup ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push('/categories')}
                    style={styles.emptyCategoriesLink}>
                    <Text style={[styles.emptyCategoriesLinkText, { color: accentColor }]}>
                      Открыть категории
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            )}

            {allowCustomCategory && isCustomCategory ? (
              <TextInput
                value={customCategoryName}
                onChangeText={setCustomCategoryName}
                placeholder="Название источника"
                placeholderTextColor={palette.textMuted}
                style={styles.input}
                maxLength={40}
                autoFocus
              />
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Комментарий</Text>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder={commentPlaceholder}
              placeholderTextColor={palette.textMuted}
              style={styles.input}
              returnKeyType="done"
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Когда</Text>
            <View style={styles.chips}>
              {DATE_OPTIONS.map((option) => {
                const selected = customDate === null && option.key === dateKey;
                return (
                  <Pressable
                    key={option.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      setCustomDate(null);
                      setDateKey(option.key);
                    }}
                    style={[
                      styles.chip,
                      { borderColor: palette.border },
                      selected && { backgroundColor: accentColor, borderColor: accentColor },
                    ]}>
                    <Text style={[styles.chipText, selected && { color: onAccentColor }]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}

              {/* Свой день: нужен, когда запись вспомнили внести позже. */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Выбрать дату в календаре"
                accessibilityState={{ selected: customDate !== null }}
                onPress={() => setIsCalendarOpen(true)}
                style={[
                  styles.chip,
                  { borderColor: palette.border },
                  customDate !== null && { backgroundColor: accentColor, borderColor: accentColor },
                ]}>
                <Text style={[styles.chipText, customDate !== null && { color: onAccentColor }]}>
                  {customDate ? `📅 ${formatDayAndMonth(customDate)}` : '📅 Другая дата'}
                </Text>
              </Pressable>
            </View>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSave }}
            disabled={!canSave}
            onPress={handleSave}
            style={({ pressed }) => [
              styles.saveButton,
              { backgroundColor: accentColor },
              !canSave && styles.saveButtonDisabled,
              pressed && styles.saveButtonPressed,
            ]}>
            <Text style={[styles.saveButtonText, { color: onAccentColor }]}>
              {isSaving ? 'Сохраняем…' : saveLabel}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {isCalendarOpen ? (
        <CalendarSheet
          value={selectedDate}
          // Будущие даты не предлагаем: запись фиксирует уже случившееся.
          maxDate={new Date()}
          onClose={() => setIsCalendarOpen(false)}
          onSelect={(date) => {
            setCustomDate(date);
            setIsCalendarOpen(false);
          }}
        />
      ) : null}

      <MessageDialog
        visible={saveError !== null}
        title="Запись не сохранена"
        message={saveError ?? ''}
        onClose={() => setSaveError(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    gap: 4,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  back: {
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    color: palette.text,
    fontSize: 24,
    fontWeight: '700',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12,
  },
  card: {
    gap: 8,
    padding: 16,
    borderRadius: radii.card,
    backgroundColor: palette.card,
    ...softShadow,
  },
  label: {
    color: palette.textMuted,
    fontSize: 13,
  },
  amountInput: {
    fontSize: 28,
    fontWeight: '700',
    paddingVertical: 4,
  },
  input: {
    color: palette.text,
    fontSize: 16,
    paddingVertical: 6,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radii.chip,
    borderWidth: 1,
    backgroundColor: palette.card,
  },
  chipText: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '500',
  },
  hint: {
    color: palette.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  emptyCategories: {
    gap: 8,
  },
  emptyCategoriesLink: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  emptyCategoriesLinkText: {
    fontSize: 15,
    fontWeight: '600',
  },
  error: {
    color: palette.danger,
    fontSize: 13,
    lineHeight: 18,
  },
  footer: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 8,
  },
  saveButton: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: radii.button,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonPressed: {
    opacity: 0.85,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
