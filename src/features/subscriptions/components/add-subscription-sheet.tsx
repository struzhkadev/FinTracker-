import { useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import { addMonths } from '@/features/finance/model';
import { useTranslation } from '@/i18n';
import {
  formatDays,
  formatFullDate,
  formatMoney,
  parseAmount,
  sanitizeAmountInput,
  toCents,
} from '@/lib/format';
import { LIMITS } from '@/lib/limits';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

import { CATEGORY_LABELS, SUBSCRIPTION_CATEGORIES } from '../logic';
import { badgeFromName, SERVICE_CATALOG, type CatalogService } from '../service-catalog';
import type { BillingPeriod, NewSubscription, SubscriptionCategory } from '../types';
import { ChevronLeftIcon, PlusIcon } from './icons';
import { ServiceBadge } from './service-badge';

const CATEGORY_COLORS: Record<SubscriptionCategory, string> = {
  entertainment: '#7C3AED',
  software: '#0F172A',
  health: '#0F766E',
  other: '#475569',
};

const PERIOD_OPTIONS: readonly {
  value: BillingPeriod;
  labelKey: 'subscriptions.add.perMonth' | 'subscriptions.add.perYear';
}[] = [
  { value: 'month', labelKey: 'subscriptions.add.perMonth' },
  { value: 'year', labelKey: 'subscriptions.add.perYear' },
];

const MIN_DAYS = 1;
const MAX_DAYS = 400;
const DAYS_STEP = 1;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

function daysUntilNextPayment(period: BillingPeriod): number {
  const today = new Date();
  const target = addMonths(today, period === 'month' ? 1 : 12);

  return Math.max(MIN_DAYS, Math.round((target.getTime() - today.getTime()) / DAY_IN_MS));
}

type AddSubscriptionSheetProps = {
  onClose: () => void;
  onSubmit: (input: NewSubscription) => Promise<void>;
  currency: string;
};

type Step = 'choice' | 'catalog' | 'form';

export function AddSubscriptionSheet({ onClose, onSubmit, currency }: AddSubscriptionSheetProps) {
  const { t, language } = useTranslation();

  const [step, setStep] = useState<Step>('choice');
  const [service, setService] = useState<CatalogService | null>(null);

  const [name, setName] = useState('');
  const [plan, setPlan] = useState('');
  const [category, setCategory] = useState<SubscriptionCategory>('entertainment');
  const [priceText, setPriceText] = useState('');
  const [period, setPeriod] = useState<BillingPeriod>('month');
  const [days, setDays] = useState(() => daysUntilNextPayment('month'));
  const [isTrial, setIsTrial] = useState(false);
  const [canPause, setCanPause] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  function pickService(picked: CatalogService) {
    setService(picked);
    setName(picked.name);
    setPlan('');
    setCategory(picked.category);
    setPriceText('');
    setPeriod('month');
    setDays(daysUntilNextPayment('month'));
    setIsTrial(false);
    setCanPause(false);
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
    setCanPause(false);
    setError(null);
    setStep('form');
  }

  async function submit() {
    if (savingRef.current || isSaving) return;

    const trimmedName = name.trim();
    const price = parseAmount(priceText);

    if (!trimmedName) {
      setError(t('subscriptions.add.errorName'));
      return;
    }
    if (trimmedName.length > LIMITS.subscriptionName) {
      setError(t('subscriptions.add.errorNameTooLong', { limit: LIMITS.subscriptionName }));
      return;
    }
    if (price === null || price < 0) {
      setError(t('subscriptions.add.errorPrice'));
      return;
    }
    if (price > LIMITS.subscriptionPrice) {
      setError(
        t('subscriptions.add.errorPriceTooBig', {
          amount: formatMoney(LIMITS.subscriptionPrice, currency, language),
        }),
      );
      return;
    }

    setError(null);
    savingRef.current = true;
    setIsSaving(true);

    const defaultDays = daysUntilNextPayment(period);
    const paymentDay = new Date();
    paymentDay.setDate(paymentDay.getDate() + days);
    const anchorDay = days === defaultDays ? new Date().getDate() : paymentDay.getDate();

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
        anchorDay,
        isTrial,
        canPause,
        chargeToday: days === defaultDays,
      });
      onClose();
    } catch (cause) {
      savingRef.current = false;
      setError(
        cause instanceof Error
          ? t('subscriptions.add.saveFailed', { message: cause.message })
          : t('subscriptions.add.saveFailedPlain'),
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
    <BottomSheet
      onClose={onClose}
      closeLabel={t('subscriptions.add.close')}
      sheetStyle={styles.sheet}>
      <View style={styles.header}>
        {step === 'choice' ? (
          <View style={styles.headerSpacer} />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.backA11y')}
            onPress={() =>
              setStep(step === 'form' && !service ? 'choice' : step === 'form' ? 'catalog' : 'choice')
            }
            style={styles.headerButton}>
            <ChevronLeftIcon size={26} color={design.ink} />
          </Pressable>
        )}

        <Text style={styles.title}>
          {step === 'choice'
            ? t('subscriptions.add.title')
            : step === 'catalog'
              ? t('subscriptions.add.catalogTitle')
              : t('subscriptions.add.formTitle')}
        </Text>

        <View style={styles.headerButton} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {step === 'choice' ? (
          <>
            <Pressable
              accessibilityRole="button"
              onPress={() => setStep('catalog')}
              style={({ pressed }) => [styles.choice, pressed && styles.pressed]}>
              <View style={styles.choiceIcon}>
                <Text style={styles.choiceGlyph}>≡</Text>
              </View>
              <View style={styles.choiceText}>
                <Text style={styles.choiceTitle}>{t('subscriptions.add.pickService')}</Text>
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={startCustom}
              style={({ pressed }) => [styles.choice, pressed && styles.pressed]}>
              <View style={styles.choiceIcon}>
                <PlusIcon size={22} color={design.card} />
              </View>
              <View style={styles.choiceText}>
                <Text style={styles.choiceTitle}>{t('subscriptions.add.customService')}</Text>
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
                  <Text style={styles.choiceHint}>{t(CATEGORY_LABELS[item.category])}</Text>
                </View>
              </Pressable>
            ))}

            <Pressable
              accessibilityRole="button"
              onPress={startCustom}
              style={({ pressed }) => [styles.catalogRow, pressed && styles.pressed]}>
              <View style={styles.customBadge}>
                <PlusIcon size={22} color={design.card} />
              </View>
              <View style={styles.choiceText}>
                <Text style={styles.choiceTitle}>{t('subscriptions.add.notInList')}</Text>
              </View>
            </Pressable>
          </>
        ) : null}

        {step === 'form' ? (
          <>
            <Field label={t('subscriptions.add.name')}>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={t('subscriptions.add.namePlaceholder')}
                placeholderTextColor={design.muted}
                maxLength={LIMITS.subscriptionName}
                style={styles.input}
              />
            </Field>

            <Field label={t('subscriptions.add.category')}>
              <View style={styles.chips}>
                {SUBSCRIPTION_CATEGORIES.map((value) => {
                  const isActive = value === category;
                  return (
                    <Pressable
                      key={value}
                      accessibilityRole="button"
                      onPress={() => setCategory(value)}
                      style={[styles.chip, isActive && styles.chipActive]}>
                      <Text style={[styles.chipLabel, isActive && styles.chipLabelActive]}>
                        {t(CATEGORY_LABELS[value])}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Field>

            <Field label={t('subscriptions.add.plan')}>
              <TextInput
                value={plan}
                onChangeText={setPlan}
                placeholder={t('subscriptions.add.planPlaceholder')}
                placeholderTextColor={design.muted}
                maxLength={LIMITS.subscriptionName}
                style={styles.input}
              />
            </Field>

            <Field label={t('subscriptions.add.price')}>
              <View style={styles.row}>
                <TextInput
                  value={priceText}
                  onChangeText={(text) => {
                    setPriceText(sanitizeAmountInput(text));
                    setError(null);
                  }}
                  placeholder={t('subscriptions.add.pricePlaceholder')}
                  placeholderTextColor={design.muted}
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
                          setDays(daysUntilNextPayment(option.value));
                        }}
                        style={[styles.segment, isActive && styles.segmentActive]}>
                        <Text
                          style={[styles.segmentLabel, isActive && styles.segmentLabelActive]}>
                          {t(option.labelKey)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </Field>

            <Field label={t('subscriptions.add.nextPayment')}>
              <View style={styles.stepper}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('subscriptions.add.less')}
                  onPress={() => setDays((value) => Math.max(MIN_DAYS, value - DAYS_STEP))}
                  style={styles.stepperButton}>
                  <Text style={styles.stepperGlyph}>−</Text>
                </Pressable>

                <View style={styles.stepperValueBlock}>
                  <Text style={styles.stepperValue}>
                    {t('subscriptions.add.inDays', { days: formatDays(days, language) })}
                  </Text>
                  <Text style={styles.stepperDate}>
                    {formatFullDate(paymentDate, language)}
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('subscriptions.add.more')}
                  onPress={() => setDays((value) => Math.min(MAX_DAYS, value + DAYS_STEP))}
                  style={styles.stepperButton}>
                  <Text style={styles.stepperGlyph}>+</Text>
                </Pressable>
              </View>
            </Field>

            <View style={styles.switchRow}>
              <View style={styles.choiceText}>
                <Text style={styles.choiceTitle}>{t('subscriptions.add.trial')}</Text>
                <Text style={styles.choiceHint}>
                  {t('subscriptions.add.trialHint', {
                    zero: formatMoney(0, currency, language),
                  })}
                </Text>
              </View>
              <Switch
                value={isTrial}
                onValueChange={setIsTrial}
                trackColor={{ true: design.card, false: design.border }}
                thumbColor={design.surface}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={styles.choiceText}>
                <Text style={styles.choiceTitle}>{t('subscriptions.add.pause')}</Text>
                <Text style={styles.choiceHint}>{t('subscriptions.add.pauseHint')}</Text>
              </View>
              <Switch
                value={canPause}
                onValueChange={setCanPause}
                trackColor={{ true: design.card, false: design.border }}
                thumbColor={design.surface}
              />
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isSaving }}
              disabled={isSaving}
              onPress={submit}
              style={({ pressed }) => [
                styles.submit,
                isSaving && styles.submitDisabled,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.submitLabel}>
                {isSaving ? t('common.saving') : t('subscriptions.add')}
              </Text>
            </Pressable>
          </>
        ) : null}
      </ScrollView>
    </BottomSheet>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    maxHeight: '92%',
    paddingHorizontal: 0,
    gap: 0,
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
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  content: {
    padding: 18,
    paddingBottom: 10,
    gap: 12,
  },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 22,
    backgroundColor: design.surface,
    ...cardShadow,
  },
  catalogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 22,
    backgroundColor: design.surface,
    ...cardShadow,
  },
  choiceIcon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.tile,
  },
  customBadge: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.surface,
  },
  choiceGlyph: {
    color: design.card,
    fontFamily: fonts.bold,
    fontSize: 20,
  },
  choiceText: {
    flex: 1,
    gap: 2,
  },
  choiceTitle: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  choiceHint: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  pressed: {
    opacity: 0.8,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    color: design.muted,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  input: {
    height: 50,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: design.border,
    backgroundColor: design.surface,
    color: design.ink,
    fontFamily: fonts.regular,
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
    borderRadius: 999,
    borderWidth: 1,
    borderColor: design.border,
    backgroundColor: design.surface,
  },
  chipActive: {
    backgroundColor: design.card,
    borderColor: design.card,
  },
  chipLabel: {
    color: design.muted,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  chipLabelActive: {
    color: design.surface,
    fontFamily: fonts.semibold,
  },
  segmented: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: 16,
    backgroundColor: design.tile,
  },
  segment: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  segmentActive: {
    backgroundColor: design.surface,
    ...cardShadow,
  },
  segmentLabel: {
    color: design.muted,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  segmentLabelActive: {
    color: design.card,
    fontFamily: fonts.semibold,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: design.border,
    backgroundColor: design.surface,
  },
  stepperButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: design.tile,
  },
  stepperGlyph: {
    color: design.card,
    fontFamily: fonts.bold,
    fontSize: 22,
  },
  stepperValueBlock: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  stepperValue: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  stepperDate: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 22,
    backgroundColor: design.surface,
  },
  error: {
    color: design.red,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  submit: {
    marginTop: 4,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    backgroundColor: design.card,
  },
  submitDisabled: {
    opacity: 0.6,
  },
  submitLabel: {
    color: design.surface,
    fontFamily: fonts.bold,
    fontSize: 15,
  },
});
