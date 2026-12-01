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
import { CalendarSheet } from '@/components/calendar-sheet';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { VerticalFade } from '@/components/vertical-fade';
import { presetLabel, useTranslation } from '@/i18n';
import { isSameDay } from '@/lib/date';
import { toUserMessage } from '@/lib/errors';
import {
  formatAmount,
  formatDayAndMonth,
  formatEditableAmount,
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

export type MoneyEntryCategory = {
  id: string;
  name: string;
  icon: string;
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
  onAccentColor: string;
  tint?: 'expense' | 'income';
  allowCategorySetup?: boolean;
  defaultCategoryId?: string | null;
  isLoadingCategories?: boolean;
  initialValue?: MoneyEntryValue;
  onSubmit: (value: MoneyEntryValue) => Promise<void>;
};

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
  allowCategorySetup = false,
  defaultCategoryId,
  isLoadingCategories = false,
  initialValue,
  onSubmit,
}: MoneyEntryFormProps) {
  const router = useRouter();
  const { t, language } = useTranslation();

  const [amount, setAmount] = useState(() =>
    initialValue ? formatEditableAmount(initialValue.amount, language) : '',
  );
  const [categoryId, setCategoryId] = useState<string | null>(initialValue?.categoryId ?? null);
  const [comment, setComment] = useState(initialValue?.comment ?? '');
  const [dateKey, setDateKey] = useState<DateOptionKey>('today');
  const [customDate, setCustomDate] = useState<Date | null>(initialValue?.date ?? null);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Synchronous ref lock prevents same-tick double taps before React re-renders.
  const isSubmitting = useRef(false);

  const resolvedCategoryId =
    categoryId ??
    (!initialValue &&
    defaultCategoryId &&
    categories.some((category) => category.id === defaultCategoryId)
      ? defaultCategoryId
      : null);

  const parsedAmount = parseMoney(amount);

  // Preserve deleted or system categories when editing historical entries.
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

  const categoryOptions = useMemo(() => {
    if (!historicalCategory) return categories;
    if (categories.some((category) => category.id === historicalCategory.id)) return categories;
    return [historicalCategory, ...categories];
  }, [categories, historicalCategory]);

  const selectedCategory = useMemo(
    () =>
      categories.find((category) => category.id === resolvedCategoryId) ??
      (resolvedCategoryId === historicalCategory?.id ? historicalCategory : null),
    [categories, resolvedCategoryId, historicalCategory],
  );
  const canSave = parsedAmount !== null && selectedCategory !== null && !isSaving;
  const [isConfirmingExit, setIsConfirmingExit] = useState(false);

  const selectedDate = useMemo(() => {
    if (customDate) return customDate;

    const option = DATE_OPTIONS.find((item) => item.key === dateKey) ?? DATE_OPTIONS[0];
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), today.getDate() - option.daysAgo, 12);
  }, [customDate, dateKey]);

  const hasInput = useMemo(() => {
    if (!initialValue) {
      const categoryChanged =
        selectedCategory !== null && selectedCategory.id !== (defaultCategoryId ?? null);
      return parsedAmount !== null || categoryChanged || comment.trim().length > 0;
    }

    const amountChanged =
      parsedAmount === null || toCents(parsedAmount) !== toCents(initialValue.amount);

    return (
      amountChanged ||
      (selectedCategory?.id ?? null) !== initialValue.categoryId ||
      comment.trim() !== initialValue.comment.trim() ||
      !isSameDay(selectedDate, initialValue.date)
    );
  }, [initialValue, defaultCategoryId, parsedAmount, selectedCategory, comment, selectedDate]);

  function requestExit() {
    if (hasInput) {
      setIsConfirmingExit(true);
      return;
    }

    goBackOrHome(router);
  }

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!hasInput) return false;
      setIsConfirmingExit(true);
      return true;
    });

    return () => subscription.remove();
  }, [hasInput]);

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

    // Fire-and-forget write: offline writes stay pending, and late rule rejections go to global sync-error-store.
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

    showToast(
      t('home.recorded', { amount: formatAmount(toCents(parsedAmount), language) }),
    );

    goBackOrHome(router);
  }

  return (
    <SafeAreaView style={styles.flex} edges={['top']}>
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
          <BackButton onPress={requestExit} label={t('common.backA11y')} />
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
                setAmount(sanitizeAmountInput(text));
                setError(null);
              }}
              placeholder={language === 'en' ? '0.00' : '0,00'}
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
                  const selected = category.id === resolvedCategoryId;
                  return (
                    <Pressable
                      key={category.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => {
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
  flex: {
    flex: 1,
  },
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
  title: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 24,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 12,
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
