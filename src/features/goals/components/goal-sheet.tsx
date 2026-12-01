import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import { CalendarSheet } from '@/components/calendar-sheet';
import type { Goal } from '@/features/finance/model';
import { formatIsoDate, toIsoDate } from '@/features/finance/model';
import { useTranslation } from '@/i18n';
import { addMonths, fromIsoDate } from '@/lib/date';
import {
  formatAmount,
  formatEditableAmount,
  formatMoney,
  parseAmount,
  parseMoney,
  sanitizeAmountInput,
  toCents,
} from '@/lib/format';
import { LIMITS } from '@/lib/limits';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type GoalFormValues = {
  title: string;
  targetAmount: number;
  deadline: string;
};

type GoalSheetProps = {
  goal: Goal | null;
  currency: string;
  onClose: () => void;
  onCreate: (values: GoalFormValues) => void;
  onUpdate: (values: GoalFormValues) => void;
  onDeposit: (delta: number) => void;
  onDelete: () => void;
};

export function GoalSheet({
  goal,
  currency,
  onClose,
  onCreate,
  onUpdate,
  onDeposit,
  onDelete,
}: GoalSheetProps) {
  const { t, language } = useTranslation();
  // Keep deposits/edits in goal.currency even if profile currency changes later.
  const goalCurrency = goal?.currency ?? currency;
  const isForeignCurrency = Boolean(goal && goal.currency !== currency);
  const [mode, setMode] = useState<'deposit' | 'form'>(goal ? 'deposit' : 'form');
  const [title, setTitle] = useState(goal?.title ?? '');
  const [target, setTarget] = useState(
    goal ? formatEditableAmount(goal.targetAmount, language) : '',
  );
  const [deadline, setDeadline] = useState(goal?.deadline ?? toIsoDate(addMonths(new Date(), 6)));
  const [deposit, setDeposit] = useState('');
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const share = goal && goal.targetAmount > 0 ? goal.savedAmount / goal.targetAmount : 0;
  const isReached = Boolean(goal && goal.targetAmount > 0 && goal.savedAmount >= goal.targetAmount);

  function toggleDepositSign() {
    setDeposit((current) =>
      current.startsWith('-') ? current.slice(1) : `-${current}`,
    );
    setError(null);
  }

  function handleDeposit() {
    const value = parseAmount(deposit);
    if (value === null || value === 0) {
      setError(t('goals.form.errorDeposit'));
      return;
    }

    const rounded = toCents(value);
    if (Math.abs(rounded) > LIMITS.moneyAmount || (goal && goal.savedAmount + rounded > LIMITS.moneyAmount)) {
      setError(
        t('entry.errorAmountTooBig', { amount: formatAmount(LIMITS.moneyAmount, language) }),
      );
      return;
    }

    if (goal && toCents(goal.savedAmount + rounded) < 0) {
      setError(
        t('goals.form.errorWithdraw', {
          amount: formatMoney(goal.savedAmount, goalCurrency, language),
        }),
      );
      return;
    }

    onDeposit(rounded);
  }

  function handleSave() {
    const trimmed = title.trim();
    const parsedTarget = parseMoney(target);

    if (!trimmed) {
      setError(t('goals.form.errorName'));
      return;
    }
    if (parsedTarget === null) {
      setError(t('goals.form.errorTarget'));
      return;
    }

    const roundedTarget = toCents(parsedTarget);
    if (roundedTarget > LIMITS.moneyAmount) {
      setError(
        t('entry.errorAmountTooBig', { amount: formatAmount(LIMITS.moneyAmount, language) }),
      );
      return;
    }

    const input = { title: trimmed, targetAmount: roundedTarget, deadline };
    if (goal) onUpdate(input);
    else onCreate(input);
  }

  return (
    <BottomSheet onClose={onClose} sheetStyle={styles.sheet}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={false}>
        {mode === 'deposit' && goal ? (
          <>
            <Text style={styles.title}>{goal.title}</Text>
            <Text style={styles.hint}>
              {t('goals.form.summary', {
                saved: formatMoney(goal.savedAmount, goalCurrency, language),
                target: formatMoney(goal.targetAmount, goalCurrency, language),
                date: formatIsoDate(goal.deadline, language),
              })}
            </Text>

            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${Math.round(Math.min(1, share) * 100)}%`,
                    backgroundColor: isReached ? design.green : design.card,
                  },
                ]}
              />
            </View>

            {isReached ? <Text style={styles.reached}>{t('goals.form.reached')}</Text> : null}

            <Text style={styles.label}>{t('goals.form.depositLabel')}</Text>
            <View style={styles.depositRow}>
              <View style={[styles.field, styles.fieldGrow]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="+/-"
                  onPress={toggleDepositSign}
                  style={styles.signToggle}>
                  <Text style={styles.signToggleText}>±</Text>
                </Pressable>
                <TextInput
                  value={deposit}
                  onChangeText={(text) => {
                    setDeposit(sanitizeAmountInput(text, { allowNegative: true }));
                    setError(null);
                  }}
                  placeholder={language === 'en' ? '0.00' : '0,00'}
                  placeholderTextColor={design.muted}
                  keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'decimal-pad'}
                  style={styles.amountInput}
                />
                <Text style={styles.currency}>{goalCurrency}</Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('goals.form.depositAction')}
                onPress={handleDeposit}
                style={({ pressed }) => [styles.depositButton, pressed && styles.pressed]}>
                <Text style={styles.depositLabel}>{t('goals.form.depositAction')}</Text>
              </Pressable>
            </View>

            <Text style={styles.hint}>{t('goals.form.depositHint')}</Text>

            {isForeignCurrency ? (
              <Text style={styles.notice}>
                {t('goals.form.currencyNotice', { currency: goalCurrency })}
              </Text>
            ) : null}

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setError(null);
                setMode('form');
              }}
              style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
              <Text style={styles.secondaryLabel}>{t('goals.form.editAction')}</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={onDelete}
              style={({ pressed }) => [styles.delete, pressed && styles.pressed]}>
              <Text style={styles.deleteLabel}>{t('goals.form.deleteAction')}</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.title}>
              {goal ? t('goals.form.editTitle') : t('goals.form.newTitle')}
            </Text>

            <Text style={styles.label}>{t('goals.form.name')}</Text>
            <View style={styles.field}>
              <TextInput
                value={title}
                onChangeText={(text) => {
                  setTitle(text);
                  setError(null);
                }}
                placeholder={t('goals.form.namePlaceholder')}
                placeholderTextColor={design.muted}
                style={styles.textInput}
                maxLength={LIMITS.goalTitle}
              />
            </View>

            <Text style={styles.label}>{t('goals.form.target')}</Text>
            <View style={styles.field}>
              <TextInput
                value={target}
                onChangeText={(text) => {
                  setTarget(sanitizeAmountInput(text));
                  setError(null);
                }}
                placeholder={t('goals.form.targetPlaceholder', { currency: goalCurrency })}
                placeholderTextColor={design.muted}
                keyboardType="decimal-pad"
                style={styles.amountInput}
              />
              <Text style={styles.currency}>{goalCurrency}</Text>
            </View>

            {isForeignCurrency ? (
              <Text style={styles.notice}>
                {t('goals.form.currencyNotice', { currency: goalCurrency })}
              </Text>
            ) : null}

            <Text style={styles.label}>{t('goals.form.deadline')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('goals.form.deadlineA11y')}
              onPress={() => setIsCalendarOpen(true)}
              style={({ pressed }) => [styles.deadline, pressed && styles.pressed]}>
              <Text style={styles.deadlineValue}>{formatIsoDate(deadline, language)}</Text>
              <Text style={styles.deadlineChevron}>›</Text>
            </Pressable>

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
                onPress={handleSave}
                style={({ pressed }) => [styles.action, styles.save, pressed && styles.pressed]}>
                <Text style={styles.saveLabel}>{t('common.save')}</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>

      {isCalendarOpen ? (
        <CalendarSheet
          value={fromIsoDate(deadline) ?? new Date()}
          minDate={new Date()}
          onClose={() => setIsCalendarOpen(false)}
          onSelect={(date) => {
            setDeadline(toIsoDate(date));
            setIsCalendarOpen(false);
          }}
        />
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    paddingHorizontal: 0,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },
  content: {
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 6,
  },
  title: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 20,
    marginBottom: 2,
  },
  notice: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
  },
  hint: {
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 17,
  },
  reached: {
    color: design.green,
    fontFamily: fonts.semibold,
    fontSize: 13.5,
  },
  label: {
    marginTop: 6,
    color: design.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  track: {
    height: 6,
    marginTop: 4,
    borderRadius: 3,
    backgroundColor: design.accentSoft,
    overflow: 'hidden',
  },
  fill: {
    height: 6,
    borderRadius: 3,
  },
  depositRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  signToggle: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.tile,
  },
  signToggleText: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 56,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: design.surface,
    borderWidth: 1,
    borderColor: design.border,
  },
  amountInput: {
    flex: 1,
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 20,
    paddingVertical: 0,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  fieldGrow: {
    flex: 1,
  },
  textInput: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.medium,
    fontSize: 16,
    paddingVertical: 0,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  currency: {
    color: design.muted,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  depositButton: {
    height: 56,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: design.green,
  },
  depositLabel: {
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  deadline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: design.surface,
    borderWidth: 1,
    borderColor: design.border,
  },
  deadlineValue: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  deadlineChevron: {
    color: design.muted,
    fontFamily: fonts.semibold,
    fontSize: 18,
  },
  error: {
    color: design.red,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  secondary: {
    height: 50,
    marginTop: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: design.tile,
  },
  secondaryLabel: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  delete: {
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  deleteLabel: {
    color: design.red,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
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
  pressed: {
    opacity: 0.85,
  },
});
