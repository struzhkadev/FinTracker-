import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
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

import { parseMoney } from '@/lib/format';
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
  /** Что сделать с заполненной формой. Ошибку форма покажет сама. */
  onSubmit: (value: MoneyEntryValue) => Promise<void>;
};

/**
 * Варианты даты без календаря: сборщик дат — нативный модуль, а для быстрого
 * ввода обычно нужны именно эти три варианта.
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
  onSubmit,
}: MoneyEntryFormProps) {
  const router = useRouter();

  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [dateKey, setDateKey] = useState<DateOptionKey>('today');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedAmount = parseMoney(amount);
  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === categoryId) ?? null,
    [categories, categoryId],
  );
  const canSave = parsedAmount !== null && selectedCategory !== null && !isSaving;

  async function handleSave() {
    if (!canSave || parsedAmount === null || !selectedCategory) return;

    const daysAgo = DATE_OPTIONS.find((option) => option.key === dateKey)?.daysAgo ?? 0;
    const today = new Date();
    // Полдень вместо полуночи: при переводе в UTC дата не «уедет» на сутки назад.
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - daysAgo,
      12,
      0,
      0,
      0,
    );

    setIsSaving(true);
    setError(null);
    try {
      await onSubmit({
        amount: parsedAmount,
        categoryId: selectedCategory.id,
        categoryName: selectedCategory.name,
        categoryIcon: selectedCategory.icon,
        comment,
        date,
      });
    } catch (cause) {
      // Firestore применяет запись локально, поэтому ошибку доступа видно
      // только здесь — молчать о ней нельзя.
      const message = cause instanceof Error ? cause.message : 'Не удалось сохранить запись.';
      setError(message);
      Alert.alert('Запись не сохранена', message);
      setIsSaving(false);
    }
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
                  const selected = category.id === categoryId;
                  return (
                    <Pressable
                      key={category.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setCategoryId(category.id)}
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
              </View>
            ) : (
              <Text style={styles.hint}>{emptyCategoriesHint}</Text>
            )}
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
                const selected = option.key === dateKey;
                return (
                  <Pressable
                    key={option.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setDateKey(option.key)}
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
