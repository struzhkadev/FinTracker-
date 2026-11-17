import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { CalendarSheet } from '@/components/calendar-sheet';
import { addMonths, formatIsoDate, toIsoDate } from '@/features/finance/model';
import type { Goal } from '@/features/finance/model';
import { useTranslation } from '@/i18n';
import { formatAmount, formatMoney, parseAmount, parseMoney, sanitizeAmountInput } from '@/lib/format';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type GoalFormInput = {
  title: string;
  targetAmount: number;
  deadline: string;
};

type GoalSheetProps = {
  /** null — создаём новую цель, иначе работаем с существующей. */
  goal: Goal | null;
  currency: string;
  onClose: () => void;
  onCreate: (input: GoalFormInput) => void;
  onUpdate: (input: GoalFormInput) => void;
  onDeposit: (amount: number) => void;
  onDelete: () => void;
};

/**
 * Шторка цели: у существующей — пополнение накоплений, у новой — создание.
 *
 * Пополнение и правку параметров держим в одной шторке: и то, и другое — работа
 * с одной целью, а два окна заставили бы пользователя каждый раз выбирать,
 * в какое зайти.
 *
 * Оформление — как у остальных шторок нового дизайна: светлая панель со
 * скруглением сверху, белые поля с рамкой, тёмно-синяя основная кнопка и
 * зелёная — на пополнение (зелёный в макете — цвет целей).
 */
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
  /**
   * Валюта цели, а не профиля.
   *
   * Накопления хранятся в валюте цели (`goal.currency`), и пополнение
   * прибавляется к ним как есть. Если человек сменил валюту профиля после
   * создания цели, суммы остаются в прежней — значит и поле, и подписи должны
   * быть в валюте цели, иначе введённое «100 BYN» молча станет «100 USD».
   */
  const goalCurrency = goal?.currency ?? currency;
  const isForeignCurrency = Boolean(goal && goal.currency !== currency);
  const [mode, setMode] = useState<'deposit' | 'form'>(goal ? 'deposit' : 'form');
  const [title, setTitle] = useState(goal?.title ?? '');
  const [target, setTarget] = useState(goal ? formatAmount(goal.targetAmount, language) : '');
  // Срок новой цели по умолчанию — полгода: как и в онбординге.
  const [deadline, setDeadline] = useState(goal?.deadline ?? toIsoDate(addMonths(new Date(), 6)));
  const [deposit, setDeposit] = useState('');
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const share = goal && goal.targetAmount > 0 ? goal.savedAmount / goal.targetAmount : 0;
  const isReached = Boolean(goal && goal.targetAmount > 0 && goal.savedAmount >= goal.targetAmount);

  function handleDeposit() {
    // Минус означает снятие. Уйти в минус по накоплениям нельзя — это же
    // требование проверяют правила Firestore.
    const value = parseAmount(deposit);
    if (value === null || value === 0) {
      setError(t('goals.form.errorDeposit'));
      return;
    }

    if (goal && goal.savedAmount + value < 0) {
      setError(
        t('goals.form.errorWithdraw', {
          amount: formatMoney(goal.savedAmount, goalCurrency, language),
        }),
      );
      return;
    }

    onDeposit(value);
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

    const input = { title: trimmed, targetAmount: parsedTarget, deadline };
    if (goal) onUpdate(input);
    else onCreate(input);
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
                    <TextInput
                      value={deposit}
                      onChangeText={(text) => {
                        // Сумма пополнения — только цифры и один разделитель.
                        setDeposit(sanitizeAmountInput(text));
                        setError(null);
                      }}
                      placeholder="0,00"
                      placeholderTextColor={design.muted}
                      keyboardType="decimal-pad"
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

                {/* Валюта профиля сменилась после создания цели — говорим прямо,
                    в чём считать: суммы цели живут в её собственной валюте. */}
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
                    maxLength={60}
                  />
                </View>

                <Text style={styles.label}>{t('goals.form.target')}</Text>
                <View style={styles.field}>
                  <TextInput
                    value={target}
                    onChangeText={(text) => {
                      // Цель измеряется в деньгах: буквы и лишние знаки отсекаем.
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
        </View>
      </View>

      {isCalendarOpen ? (
        <CalendarSheet
          value={fromIsoDate(deadline)}
          minDate={new Date()}
          onClose={() => setIsCalendarOpen(false)}
          onSelect={(date) => {
            setDeadline(toIsoDate(date));
            setIsCalendarOpen(false);
          }}
        />
      ) : null}
    </Modal>
  );
}

/** «2026-11-11» → Date, чтобы календарь открылся на выбранном сроке. */
function fromIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return new Date();

  // Полдень вместо полуночи: при переводе в UTC дата не «уедет» на сутки назад.
  return new Date(year, month - 1, day, 12);
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: '#F5F8FE',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginTop: 10,
    borderRadius: 2,
    backgroundColor: design.border,
  },
  content: {
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 26,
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
    backgroundColor: '#C1D7FC',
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
    // Без этого Android рисует текст чуть ниже центра поля — цифры «съезжают».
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
