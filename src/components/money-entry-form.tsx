import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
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

import { BackButton } from '@/components/back-button';
import { VerticalFade } from '@/components/vertical-fade';
import { CalendarSheet } from '@/components/calendar-sheet';import { ConfirmDialog } from '@/components/confirm-dialog';
import { toUserMessage } from '@/lib/errors';
import { presetLabel, useTranslation } from '@/i18n';
import {
  formatAmount,
  formatDayAndMonth,
  parseMoney,
  sanitizeAmountInput,
  toCents,
} from '@/lib/format';
import { LIMITS } from '@/lib/limits';
import { goBackOrHome } from '@/lib/navigation';
import { reportSyncError } from '@/store/sync-error-store';
import { showToast } from '@/store/toast-store';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';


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
  /** Ключ перевода пресета; null или undefined — категория пользователя. */
  presetKey?: string | null;
};

export type MoneyEntryValue = {
  amount: number;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  comment: string;
  date: Date;
  presetKey?: string | null;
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
   * Тёплый или зелёный оттенок фона сверху — как на макетах форм.
   * Расход — розовый, доход — мятно-зелёный.
   */
  tint?: 'expense' | 'income';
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
   * Категория, которую предлагаем сразу — из последней такой операции.
   * Люди тратят на одно и то же, и выбирать категорию каждый раз незачем.
   */
  defaultCategoryId?: string | null;
  /**
   * Категории ещё загружаются. Без этого флага первые кадры показывали
   * «Категорий нет» — и пользователь уходил заводить уже существующую.
   */
  isLoadingCategories?: boolean;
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
  { key: 'today', labelKey: 'date.today', daysAgo: 0 },
  { key: 'yesterday', labelKey: 'date.yesterday', daysAgo: 1 },
  { key: 'before', labelKey: 'date.beforeYesterday', daysAgo: 2 },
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
  tint,
  allowCustomCategory = false,
  allowCategorySetup = false,
  defaultCategoryId,
  isLoadingCategories = false,
  initialValue,
  onSubmit,
}: MoneyEntryFormProps) {
  const router = useRouter();
  const { t, language } = useTranslation();

  const [amount, setAmount] = useState(() =>
    initialValue ? formatAmount(initialValue.amount, language) : '',
  );
  const [categoryId, setCategoryId] = useState<string | null>(
    initialValue?.categoryId ?? defaultCategoryId ?? null,
  );
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [comment, setComment] = useState(initialValue?.comment ?? '');
  const [dateKey, setDateKey] = useState<DateOptionKey>('today');
  /** Дата из календаря: если выбрана, она важнее быстрых вариантов. */
  const [customDate, setCustomDate] = useState<Date | null>(initialValue?.date ?? null);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /**
   * Замок от двойного нажатия. `useState` здесь не годится: оба нажатия
   * приходят в один тик, и `isSaving` не успевает стать `true`.
   */
  const isSubmitting = useRef(false);

  const parsedAmount = parseMoney(amount);
  const customCategory = useMemo(() => {
    const name = customCategoryName.trim();
    if (!isCustomCategory || !name) return null;

    return { id: CUSTOM_CATEGORY_ID, name, icon: CUSTOM_CATEGORY_ICON, presetKey: null };
  }, [isCustomCategory, customCategoryName]);
  /**
   * Категория из самой записи — на случай, когда её уже нет в списке: удалили,
   * это списание подписки (`categoryId: 'subscriptions'`) или старый ключ дохода
   * (`salary`). Раньше в таких случаях ни один чип не выбирался, а «Сохранить»
   * оставалась неактивной без единого объяснения.
   */
  const historicalCategory = useMemo<MoneyEntryCategory | null>(() => {
    const name = initialValue?.categoryName.trim();
    if (!initialValue || !name) return null;
    return {
      id: initialValue.categoryId,
      name,
      icon: initialValue.categoryIcon,
      presetKey: initialValue.presetKey ?? null,
    };
  }, [initialValue]);

  /** Список для показа: историческая категория сверху, если её нет в обычном. */
  const categoryOptions = useMemo(() => {
    if (!historicalCategory) return categories;
    if (categories.some((category) => category.id === historicalCategory.id)) return categories;
    return [historicalCategory, ...categories];
  }, [categories, historicalCategory]);

  const selectedCategory = useMemo(
    () =>
      customCategory ??
      categories.find((category) => category.id === categoryId) ??
      (categoryId === historicalCategory?.id ? historicalCategory : null),
    [categories, categoryId, customCategory, historicalCategory],
  );
  const canSave = parsedAmount !== null && selectedCategory !== null && !isSaving;
  /** Спрашиваем подтверждение выхода, если в форме что-то введено. */
  const [isConfirmingExit, setIsConfirmingExit] = useState(false);

  const selectedDate = useMemo(() => {
    if (customDate) return customDate;

    const option = DATE_OPTIONS.find((item) => item.key === dateKey) ?? DATE_OPTIONS[0];
    const today = new Date();
    // Полдень вместо полуночи: при переводе в UTC дата не «уедет» на сутки назад.
    return new Date(today.getFullYear(), today.getMonth(), today.getDate() - option.daysAgo, 12);
  }, [customDate, dateKey]);

  /**
   * Есть ли в форме несохранённое.
   *
   * Для новой записи — любое заполненное поле. В режиме правки сравниваем с
   * исходными значениями: открыл запись, ничего не менял, «Назад» — закрывается
   * сразу, без лишнего вопроса.
   */
  const hasInput = useMemo(() => {
    if (!initialValue) {
      return parsedAmount !== null || selectedCategory !== null || comment.trim().length > 0;
    }

    const isSameDay = (left: Date, right: Date): boolean =>
      left.getFullYear() === right.getFullYear() &&
      left.getMonth() === right.getMonth() &&
      left.getDate() === right.getDate();

    const amountChanged =
      parsedAmount !== null && toCents(parsedAmount) !== toCents(initialValue.amount);

    return (
      amountChanged ||
      (selectedCategory?.id ?? null) !== initialValue.categoryId ||
      comment.trim() !== initialValue.comment.trim() ||
      !isSameDay(selectedDate, initialValue.date)
    );
  }, [initialValue, parsedAmount, selectedCategory, comment, selectedDate]);

  function requestExit() {
    if (hasInput) {
      setIsConfirmingExit(true);
      return;
    }

    goBackOrHome(router);
  }

  // Системная «Назад» тоже не должна молча стирать введённое.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!hasInput) return false;
      setIsConfirmingExit(true);
      return true;
    });

    return () => subscription.remove();
  }, [hasInput]);

  /**
   * Почему сохранить нельзя. Проверки повторяют правила Firestore: без них
   * запись уходит на сервер, отбивается и откатывается уже после закрытия формы.
   */
  function validationMessage(amountValue: number, category: MoneyEntryCategory): string | null {
    if (amountValue > LIMITS.moneyAmount) {
      return t('entry.errorAmountTooBig', {
        amount: formatAmount(LIMITS.moneyAmount, language),
      });
    }
    if (category.name.length > LIMITS.categoryName) {
      return t('entry.errorCategoryTooLong', { limit: LIMITS.categoryName });
    }
    return null;
  }

  function handleSave() {
    if (isSubmitting.current || parsedAmount === null || !selectedCategory) return;

    const problem = validationMessage(parsedAmount, selectedCategory);
    if (problem) {
      setError(problem);
      return;
    }

    isSubmitting.current = true;
    setIsSaving(true);
    setError(null);

    // Не ждём ответа сервера. Firestore завершает промис setDoc только после
    // подтверждения: без сети запись остаётся в локальной очереди, промис не
    // завершается — и окно висело бы на «Сохраняем…» вечно. Запись уже
    // применена локально, поэтому закрываем форму сразу.
    //
    // Ошибку показываем через общий канал, а не локальным диалогом: к моменту
    // отказа (например, `permission-denied` от правил) форма уже размонтирована,
    // и `setState` в неё не сработал бы — запись исчезла бы молча.
    void onSubmit({
      amount: toCents(parsedAmount),
      categoryId: selectedCategory.id,
      categoryName: selectedCategory.name,
      categoryIcon: selectedCategory.icon,
      presetKey: selectedCategory.presetKey ?? null,
      comment,
      date: selectedDate,
    }).catch((cause: unknown) => {
      reportSyncError(toUserMessage(cause, t('common.saveError')));
    });

    // Подтверждение: форма закрывается сразу, и без него человек не понимает,
    // что запись прошла. Показываем сумму — так видно, что сохранилось именно
    // то, что он ввёл.
    showToast(
      t('home.recorded', { amount: formatAmount(toCents(parsedAmount), language) }),
    );

    goBackOrHome(router);
  }

  return (
    <SafeAreaView style={styles.flex} edges={['top']}>
      {/* Оттенок на весь экран, как на макетах: розовый у расхода, зелёный у дохода. */}
      {tint ? (
        <VerticalFade
          style={styles.tintLayer}
          stops={
            tint === 'expense'
              ? [
                  { color: '#F3B8BE', opacity: 0.9, offset: 0 },
                  { color: '#F6D6DA', opacity: 0.55, offset: 0.28 },
                  { color: '#F6D6DA', opacity: 0.22, offset: 0.6 },
                  { color: '#F6D6DA', opacity: 0, offset: 1 },
                ]
              : [
                  { color: '#B7E4C7', opacity: 0.9, offset: 0 },
                  { color: '#D5EEDF', opacity: 0.55, offset: 0.28 },
                  { color: '#D5EEDF', opacity: 0.22, offset: 0.6 },
                  { color: '#D5EEDF', opacity: 0, offset: 1 },
                ]
          }
        />
      ) : null}

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <BackButton onPress={requestExit} label={t('common.back')} />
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
              onChangeText={(text) => {
                // Только цифры и один разделитель: буквы в сумме недопустимы.
                setAmount(sanitizeAmountInput(text));
                setError(null);
              }}
              placeholder="0,00"
              placeholderTextColor={design.muted}
              keyboardType="decimal-pad"
              style={[styles.amountInput, { color: accentColor }]}
              autoFocus
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>{categoryLabel}</Text>

            {isLoadingCategories && categories.length === 0 ? (
              <Text style={styles.hint}>{t('entry.loadingCategories')}</Text>
            ) : categoryOptions.length > 0 ? (
              <View style={styles.chips}>
                {categoryOptions.map((category) => {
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
                        { borderColor: design.border },
                        selected && { backgroundColor: accentColor, borderColor: accentColor },
                      ]}>
                      <Text
                        style={[
                          styles.chipText,
                          selected && { color: onAccentColor },
                        ]}>
                        {category.icon} {presetLabel(category.presetKey, category.name, t)}
                      </Text>
                    </Pressable>
                  );
                })}

                {allowCustomCategory ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('entry.customSource')}
                    accessibilityState={{ selected: isCustomCategory }}
                    onPress={() => setIsCustomCategory(true)}
                    style={[
                      styles.chip,
                      { borderColor: design.border },
                      isCustomCategory && { backgroundColor: accentColor, borderColor: accentColor },
                    ]}>
                    <Text style={[styles.chipText, isCustomCategory && { color: onAccentColor }]}>
                      {CUSTOM_CATEGORY_ICON} {t('entry.customSourceShort')}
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
                      {t('entry.openCategories')}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            )}

            {allowCustomCategory && isCustomCategory ? (
              <TextInput
                value={customCategoryName}
                onChangeText={setCustomCategoryName}
                placeholder={t('entry.sourceNamePlaceholder')}
                placeholderTextColor={design.muted}
                style={styles.input}
                maxLength={40}
                autoFocus
              />
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>{t('common.comment')}</Text>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder={commentPlaceholder}
              placeholderTextColor={design.muted}
              style={styles.input}
              maxLength={LIMITS.comment}
              returnKeyType="done"
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>{t('common.when')}</Text>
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
                      { borderColor: design.border },
                      selected && { backgroundColor: accentColor, borderColor: accentColor },
                    ]}>
                    <Text style={[styles.chipText, selected && { color: onAccentColor }]}>
                      {t(option.labelKey)}
                    </Text>
                  </Pressable>
                );
              })}

              {/* Свой день: нужен, когда запись вспомнили внести позже. */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('entry.pickDate')}
                accessibilityState={{ selected: customDate !== null }}
                onPress={() => setIsCalendarOpen(true)}
                style={[
                  styles.chip,
                  { borderColor: design.border },
                  customDate !== null && { backgroundColor: accentColor, borderColor: accentColor },
                ]}>
                <Text style={[styles.chipText, customDate !== null && { color: onAccentColor }]}>
                  {customDate
                    ? `📅 ${formatDayAndMonth(customDate, language)}`
                    : t('entry.otherDateChip')}
                </Text>
              </Pressable>
            </View>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          {/* Кнопка живёт в потоке сразу под «Когда»: она не приклеена к навбару
              и не уезжает под него, если блок категорий вырос. */}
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
              {isSaving ? t('common.saving') : saveLabel}
            </Text>
          </Pressable>
        </ScrollView>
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

      <ConfirmDialog
        visible={isConfirmingExit}
        title={t('entry.exitTitle')}
        message={t('entry.exitText')}
        confirmLabel={t('entry.exitConfirm')}
        cancelLabel={t('common.stay')}
        destructive
        onConfirm={() => {
          setIsConfirmingExit(false);
          goBackOrHome(router);
        }}
        onCancel={() => setIsConfirmingExit(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  /** Цветной слой на всю страницу: плавно уходит в прозрачность к низу. */
  tintLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 4,
  },
  back: {
    alignSelf: 'flex-start',
  },
  title: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 24,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 12,
    // Панель навигации плавает поверх контента: запас, чтобы кнопка
    // «Сохранить» не оказалась под стеклом.
    paddingBottom: 108,
    gap: 12,
  },
  card: {
    gap: 8,
    padding: 16,
    borderRadius: 22,
    backgroundColor: design.surface,
    ...cardShadow,
  },
  label: {
    color: design.muted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  amountInput: {
    fontFamily: fonts.bold,
    fontSize: 34,
    paddingVertical: 4,
  },
  input: {
    color: design.ink,
    fontFamily: fonts.regular,
    fontSize: 15,
    paddingVertical: 6,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    height: 38,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    backgroundColor: design.surface,
  },
  chipText: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  hint: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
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
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  error: {
    color: design.red,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  saveButton: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    marginTop: 4,
    borderRadius: 14,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonPressed: {
    opacity: 0.85,
  },
  saveButtonText: {
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
});
