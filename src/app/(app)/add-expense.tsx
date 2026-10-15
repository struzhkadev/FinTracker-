import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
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

import { createExpense } from '@/features/expenses/repository';
import { subscribeToCategories } from '@/features/finance/collections';
import type { Category } from '@/features/finance/model';
import { parseMoney } from '@/lib/format';
import { useAuthStore } from '@/store/auth-store';
import { palette, radii, softShadow } from '@/theme/palette';

/**
 * Варианты даты без календаря: сборщик дат — нативный модуль, а для быстрого
 * ввода траты чаще всего нужны именно эти три варианта.
 */
const DATE_OPTIONS = [
  { key: 'today', label: 'Сегодня', daysAgo: 0 },
  { key: 'yesterday', label: 'Вчера', daysAgo: 1 },
  { key: 'before', label: 'Позавчера', daysAgo: 2 },
] as const;

type DateOptionKey = (typeof DATE_OPTIONS)[number]['key'];

export default function AddExpenseScreen() {
  const router = useRouter();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [dateKey, setDateKey] = useState<DateOptionKey>('today');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;
    return subscribeToCategories(uid, setCategories);
  }, [uid]);

  const parsedAmount = parseMoney(amount);
  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === categoryId) ?? null,
    [categories, categoryId],
  );
  const canSave = parsedAmount !== null && selectedCategory !== null && !isSaving;

  async function handleSave() {
    if (!uid || !canSave || parsedAmount === null || !selectedCategory) return;

    const daysAgo = DATE_OPTIONS.find((option) => option.key === dateKey)?.daysAgo ?? 0;
    const today = new Date();
    // Полдень вместо полуночи: при переводе в UTC дата не «уедет» на сутки назад.
    const spentAt = new Date(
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
      await createExpense(uid, {
        amount: parsedAmount,
        categoryId: selectedCategory.id,
        categoryName: selectedCategory.name,
        categoryIcon: selectedCategory.icon,
        comment,
        spentAt,
      });
      router.back();
    } catch (cause) {
      // Firestore применяет запись локально, поэтому ошибку доступа видно
      // только здесь — молчать о ней нельзя.
      const message =
        cause instanceof Error ? cause.message : 'Не удалось сохранить расход.';
      setError(message);
      Alert.alert('Расход не сохранён', message);
      setIsSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            style={styles.back}>
            <Text style={styles.backText}>← Назад</Text>
          </Pressable>
          <Text style={styles.title}>Новый расход</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <Text style={styles.label}>Сумма</Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="0,00"
              placeholderTextColor={palette.textMuted}
              keyboardType="decimal-pad"
              style={styles.amountInput}
              autoFocus
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Категория</Text>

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
                        selected ? styles.chipSelected : styles.chipIdle,
                      ]}>
                      <Text
                        style={[
                          styles.chipText,
                          selected ? styles.chipTextSelected : styles.chipTextIdle,
                        ]}>
                        {category.icon} {category.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.hint}>
                Категорий нет. Их можно добавить в онбординге — без категории расход
                сохранить нельзя.
              </Text>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Комментарий</Text>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Например, обед с коллегами"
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
                    style={[styles.chip, selected ? styles.chipSelected : styles.chipIdle]}>
                    <Text
                      style={[
                        styles.chipText,
                        selected ? styles.chipTextSelected : styles.chipTextIdle,
                      ]}>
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
              !canSave && styles.saveButtonDisabled,
              pressed && styles.saveButtonPressed,
            ]}>
            <Text style={styles.saveButtonText}>
              {isSaving ? 'Сохраняем…' : 'Сохранить расход'}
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
    color: palette.accent,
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
    color: palette.text,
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
  },
  chipIdle: {
    borderColor: palette.border,
    backgroundColor: palette.card,
  },
  chipSelected: {
    borderColor: palette.accent,
    backgroundColor: palette.accent,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  chipTextIdle: {
    color: palette.text,
  },
  chipTextSelected: {
    color: palette.card,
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
    backgroundColor: palette.accent,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonPressed: {
    opacity: 0.85,
  },
  saveButtonText: {
    color: palette.card,
    fontSize: 16,
    fontWeight: '600',
  },
});
