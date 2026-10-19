import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { addMonths } from '@/features/finance/model';
import { formatFullDate, formatMoney, toCents } from '@/lib/format';
import { LIMITS } from '@/lib/limits';

import { CATEGORY_LABELS, CATEGORY_OPTIONS } from '../logic';
import { palette, radii, softShadow } from '../palette';
import { badgeFromName, SERVICE_CATALOG, type CatalogService } from '../service-catalog';
import type { BillingPeriod, NewSubscription, SubscriptionCategory } from '../types';
import { ChevronLeftIcon, CloseIcon, PlusIcon } from './icons';
import { ServiceBadge } from './service-badge';

/** Цвет плашки для подписки, добавленной вручную: по категории. */
const CATEGORY_COLORS: Record<SubscriptionCategory, string> = {
  entertainment: '#7C3AED',
  software: '#0F172A',
  health: '#0F766E',
  other: '#475569',
};

const PERIOD_OPTIONS: readonly { value: BillingPeriod; label: string }[] = [
  { value: 'month', label: 'В месяц' },
  { value: 'year', label: 'В год' },
];

const MIN_DAYS = 1;
// Год в 366 дней (высокосный) не должен упираться в предел.
const MAX_DAYS = 400;
const DAYS_STEP = 1;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

/**
 * Дней до следующего платежа по календарю.
 *
 * «Через 30 дней» — неверно: в месяце бывает 28, 29, 30 или 31 день. Поэтому
 * целимся в ту же дату следующего месяца (16 октября → 16 ноября) и уже потом
 * считаем, сколько это дней.
 */
function daysUntilNextPayment(period: BillingPeriod): number {
  const today = new Date();
  const target = addMonths(today, period === 'month' ? 1 : 12);

  return Math.max(MIN_DAYS, Math.round((target.getTime() - today.getTime()) / DAY_IN_MS));
}

type AddSubscriptionSheetProps = {
  onClose: () => void;
  onSubmit: (input: NewSubscription) => Promise<void>;
};

type Step = 'choice' | 'catalog' | 'form';

/**
 * Добавление подписки: сначала выбор между готовым сервисом и своим,
 * затем форма с предзаполненными полями.
 *
 * Каталог нужен, чтобы не заставлять вводить название, цену и тариф руками:
 * для известных сервисов они уже есть, пользователю остаётся проверить цену
 * и указать дату списания.
 *
 * Компонент монтируется заново на каждое открытие (родитель рендерит его по
 * условию), поэтому состояние не «запоминает» предыдущий ввод и сбрасывать
 * его эффектом не нужно.
 */
export function AddSubscriptionSheet({ onClose, onSubmit }: AddSubscriptionSheetProps) {
  const { height: windowHeight } = useWindowDimensions();

  const [step, setStep] = useState<Step>('choice');
  const [service, setService] = useState<CatalogService | null>(null);

  const [name, setName] = useState('');
  const [plan, setPlan] = useState('');
  const [category, setCategory] = useState<SubscriptionCategory>('entertainment');
  const [priceText, setPriceText] = useState('');
  const [period, setPeriod] = useState<BillingPeriod>('month');
  const [days, setDays] = useState(() => daysUntilNextPayment('month'));
  const [isTrial, setIsTrial] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function pickService(picked: CatalogService) {
    setService(picked);
    setName(picked.name);
    setPlan(picked.plan);
    setCategory(picked.category);
    setPriceText(String(picked.price).replace('.', ','));
    setPeriod(picked.period);
    // Следующее списание — через календарный месяц от сегодня, а не через 30 дней.
    setDays(daysUntilNextPayment(picked.period));
    setIsTrial(false);
    setError(null);
    setStep('form');
  }

  function startCustom() {
    setService(null);
    setName('');
    setPlan('');
    setCategory('entertainment');
    setPriceText('');
    setPeriod('month');
    setDays(daysUntilNextPayment('month'));
    setIsTrial(false);
    setError(null);
    setStep('form');
  }

  /**
   * Разбор цены: ровно одно число, точка или запятая как разделитель.
   *
   * `Number.parseFloat` здесь не годится: на «1.234,56» он молча возвращал 1.234,
   * то есть цена занижалась в 1000 раз без единой ошибки.
   */
  function parsePrice(value: string): number | null {
    const normalized = value.replace(/\s/g, '').replace(',', '.');
    if (!normalized || !/^\d+(\.\d+)?$/.test(normalized)) return null;

    const price = Number(normalized);
    return Number.isFinite(price) ? price : null;
  }

  async function submit() {
    const trimmedName = name.trim();
    const price = parsePrice(priceText);

    if (!trimmedName) {
      setError('Укажите название подписки');
      return;
    }
    if (trimmedName.length > LIMITS.subscriptionName) {
      setError(`Название длиннее ${LIMITS.subscriptionName} символов — сервер такую подписку не примет.`);
      return;
    }
    if (price === null || price < 0) {
      setError('Укажите цену числом, например 9,99');
      return;
    }
    if (price > LIMITS.subscriptionPrice) {
      setError(`Слишком большая цена: максимум ${formatMoney(LIMITS.subscriptionPrice, 'BYN')}.`);
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      await onSubmit({
        serviceKey: service?.key ?? null,
        name: trimmedName,
        category,
        plan: plan.trim(),
        price: toCents(price),
        period,
        color: service?.color ?? CATEGORY_COLORS[category],
        badge: badgeFromName(trimmedName),
        daysUntilPayment: days,
        isTrial,
        canPause: service?.canPause ?? false,
        // Заметку в форме не спрашиваем: она переключается в карточке подписки.
        note: 'personal',
      });
      onClose();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? `Не удалось сохранить: ${cause.message}`
          : 'Не удалось сохранить подписку',
      );
    } finally {
      setIsSaving(false);
    }
  }

  const paymentDate = (() => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date;
  })();

  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Закрыть добавление подписки"
          onPress={onClose}
        />

        <View style={[styles.sheet, { maxHeight: windowHeight * 0.92 }]}>
          <View style={styles.handle} />

          <View style={styles.header}>
            {step === 'choice' ? (
              <View style={styles.headerSpacer} />
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Назад"
                onPress={() => setStep(step === 'form' && !service ? 'choice' : step === 'form' ? 'catalog' : 'choice')}
                style={styles.headerButton}>
                <ChevronLeftIcon size={26} color={palette.text} />
              </Pressable>
            )}

            <Text style={styles.title}>
              {step === 'choice' ? 'Новая подписка' : step === 'catalog' ? 'Выбор сервиса' : 'Данные подписки'}
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Закрыть"
              onPress={onClose}
              style={styles.headerButton}>
              <CloseIcon size={22} color={palette.textMuted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {step === 'choice' ? (
              <>
                <Text style={styles.hint}>
                  Выберите готовый сервис — название, тариф и цену подставим сами. Или заполните
                  всё вручную.
                </Text>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => setStep('catalog')}
                  style={({ pressed }) => [styles.choice, pressed && styles.pressed]}>
                  <View style={styles.choiceIcon}>
                    <Text style={styles.choiceGlyph}>≡</Text>
                  </View>
                  <View style={styles.choiceText}>
                    <Text style={styles.choiceTitle}>Выбрать существующий сервис</Text>
                    <Text style={styles.choiceHint}>
                      {SERVICE_CATALOG.map((item) => item.name).join(', ')}
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={startCustom}
                  style={({ pressed }) => [styles.choice, pressed && styles.pressed]}>
                  <View style={styles.choiceIcon}>
                    <PlusIcon size={22} color={palette.accent} />
                  </View>
                  <View style={styles.choiceText}>
                    <Text style={styles.choiceTitle}>Добавить свой сервис</Text>
                    <Text style={styles.choiceHint}>Название, категория, цена и дата списания</Text>
                  </View>
                </Pressable>
              </>
            ) : null}

            {step === 'catalog' ? (
              <>
                {SERVICE_CATALOG.map((item) => (
                  <Pressable
                    key={item.key}
                    accessibilityRole="button"
                    onPress={() => pickService(item)}
                    style={({ pressed }) => [styles.catalogRow, pressed && styles.pressed]}>
                    <ServiceBadge
                      subscription={{
                        serviceKey: item.key,
                        name: item.name,
                        color: item.color,
                        badge: badgeFromName(item.name),
                      }}
                      size={46}
                    />
                    <View style={styles.choiceText}>
                      <Text style={styles.choiceTitle}>{item.name}</Text>
                      <Text style={styles.choiceHint}>
                        {CATEGORY_LABELS[item.category]} · {formatMoney(item.price, 'BYN')}
                        {item.period === 'month' ? ' / мес' : ' / год'}
                      </Text>
                    </View>
                  </Pressable>
                ))}

                <Pressable
                  accessibilityRole="button"
                  onPress={startCustom}
                  style={({ pressed }) => [styles.catalogRow, pressed && styles.pressed]}>
                  <View style={[styles.choiceIcon, styles.customIcon]}>
                    <PlusIcon size={22} color={palette.accent} />
                  </View>
                  <View style={styles.choiceText}>
                    <Text style={styles.choiceTitle}>Своего сервиса нет в списке</Text>
                    <Text style={styles.choiceHint}>Заполнить вручную</Text>
                  </View>
                </Pressable>
              </>
            ) : null}

            {step === 'form' ? (
              <>
                <Field label="Название">
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Например, Spotify Premium"
                    placeholderTextColor={palette.textMuted}
                    style={styles.input}
                    maxLength={LIMITS.subscriptionName}
                  />
                </Field>

                <Field label="Категория">
                  <View style={styles.chips}>
                    {CATEGORY_OPTIONS.filter((option) => option.value !== 'all').map((option) => {
                      const value = option.value as SubscriptionCategory;
                      const isActive = value === category;
                      return (
                        <Pressable
                          key={value}
                          accessibilityRole="button"
                          onPress={() => setCategory(value)}
                          style={[styles.chip, isActive && styles.chipActive]}>
                          <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>
                            {option.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </Field>

                <Field label="Тариф (необязательно)">
                  <TextInput
                    value={plan}
                    onChangeText={setPlan}
                    placeholder="Индивидуальный"
                    placeholderTextColor={palette.textMuted}
                    style={styles.input}
                  />
                </Field>

                <Field label="Цена">
                  <View style={styles.row}>
                    <TextInput
                      value={priceText}
                      onChangeText={setPriceText}
                      placeholder="9,99"
                      placeholderTextColor={palette.textMuted}
                      keyboardType="decimal-pad"
                      maxLength={12}
                      style={[styles.input, styles.rowInput]}
                    />
                    <View style={styles.segmented}>
                      {PERIOD_OPTIONS.map((option) => {
                        const isActive = option.value === period;
                        return (
                          <Pressable
                            key={option.value}
                            accessibilityRole="button"
                            onPress={() => {
                              setPeriod(option.value);
                              // Смена периода меняет и ожидаемую дату платежа.
                              setDays(daysUntilNextPayment(option.value));
                            }}
                            style={[styles.segment, isActive && styles.segmentActive]}>
                            <Text
                              style={[styles.segmentLabel, isActive && styles.segmentLabelActive]}>
                              {option.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </Field>

                <Field label="Следующее списание">
                  <View style={styles.stepper}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Меньше"
                      onPress={() => setDays((value) => Math.max(MIN_DAYS, value - DAYS_STEP))}
                      style={styles.stepperButton}>
                      <Text style={styles.stepperGlyph}>−</Text>
                    </Pressable>

                    <View style={styles.stepperValueBlock}>
                      <Text style={styles.stepperValue}>
                        Через {days} {daysWord(days)}
                      </Text>
                      <Text style={styles.stepperDate}>{formatFullDate(paymentDate)}</Text>
                    </View>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Больше"
                      onPress={() => setDays((value) => Math.min(MAX_DAYS, value + DAYS_STEP))}
                      style={styles.stepperButton}>
                      <Text style={styles.stepperGlyph}>+</Text>
                    </Pressable>
                  </View>
                </Field>

                <View style={styles.switchRow}>
                  <View style={styles.choiceText}>
                    <Text style={styles.choiceTitle}>Пробный период</Text>
                    <Text style={styles.choiceHint}>
                      В списке покажем 0,00 BYN и метку Trial до даты окончания
                    </Text>
                  </View>
                  <Switch
                    value={isTrial}
                    onValueChange={setIsTrial}
                    trackColor={{ true: palette.accent, false: palette.border }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                {error ? <Text style={styles.error}>{error}</Text> : null}

                <Pressable
                  accessibilityRole="button"
                  disabled={isSaving}
                  onPress={submit}
                  style={({ pressed }) => [
                    styles.submit,
                    isSaving && styles.submitDisabled,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.submitLabel}>
                    {isSaving ? 'Сохраняем…' : 'Добавить подписку'}
                  </Text>
                </Pressable>
              </>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** Подпись и поле — единый вид для всех полей формы. */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

/** «1 день», «2 дня», «12 дней» — слово к числу дней. */
function daysWord(count: number): string {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return 'дней';
  if (last === 1) return 'день';
  if (last >= 2 && last <= 4) return 'дня';
  return 'дней';
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: palette.background,
    ...softShadow,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginTop: 10,
    backgroundColor: palette.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  headerSpacer: {
    width: 36,
  },
  headerButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    color: palette.text,
    fontSize: 18,
    fontWeight: '700',
  },
  content: {
    padding: 18,
    paddingBottom: 28,
    gap: 12,
  },
  hint: {
    color: palette.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radii.card,
    backgroundColor: palette.card,
    ...softShadow,
  },
  catalogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radii.card,
    backgroundColor: palette.card,
    ...softShadow,
  },
  choiceIcon: {
    width: 46,
    height: 46,
    borderRadius: radii.icon,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.accentSofter,
  },
  customIcon: {
    borderWidth: 1,
    borderColor: palette.border,
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
  },
  choiceGlyph: {
    color: palette.accent,
    fontSize: 20,
    fontWeight: '700',
  },
  choiceText: {
    flex: 1,
    gap: 2,
  },
  choiceTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '600',
  },
  choiceHint: {
    color: palette.textMuted,
    fontSize: 12,
  },
  pressed: {
    opacity: 0.8,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    color: palette.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  input: {
    height: 50,
    paddingHorizontal: 14,
    borderRadius: radii.button,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.card,
    color: palette.text,
    fontSize: 15,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowInput: {
    flex: 1,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 14,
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
  segmented: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: radii.button,
    backgroundColor: palette.neutralSoft,
  },
  segment: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radii.button - 2,
  },
  segmentActive: {
    backgroundColor: palette.card,
    ...softShadow,
  },
  segmentLabel: {
    color: palette.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  segmentLabelActive: {
    color: palette.accent,
    fontWeight: '600',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 8,
    borderRadius: radii.button,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.card,
  },
  stepperButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    backgroundColor: palette.accentSofter,
  },
  stepperGlyph: {
    color: palette.accent,
    fontSize: 22,
    fontWeight: '700',
  },
  stepperValueBlock: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  stepperValue: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '600',
  },
  stepperDate: {
    color: palette.textMuted,
    fontSize: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radii.card,
    backgroundColor: palette.card,
  },
  error: {
    color: palette.danger,
    fontSize: 13,
  },
  submit: {
    marginTop: 4,
    paddingVertical: 16,
    borderRadius: radii.button,
    alignItems: 'center',
    backgroundColor: palette.accent,
  },
  submitDisabled: {
    opacity: 0.6,
  },
  submitLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
