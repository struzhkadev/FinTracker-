import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { CalendarSheet } from '@/components/calendar-sheet';
import { Button } from '@/components/button';
import { ProgressBar } from '@/components/progress-bar';
import { addMonths, formatIsoDate, toIsoDate } from '@/features/finance/model';
import type { Goal } from '@/features/finance/model';
import { useTranslation } from '@/i18n';
import { formatAmount, formatMoney, parseAmount, parseMoney } from '@/lib/format';
import { palette, radii, softShadow } from '@/theme/palette';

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
  const [mode, setMode] = useState<'deposit' | 'form'>(goal ? 'deposit' : 'form');
  const [title, setTitle] = useState(goal?.title ?? '');
  const [target, setTarget] = useState(goal ? formatAmount(goal.targetAmount, language) : '');
  // Срок новой цели по умолчанию — полгода: как и в онбординге.
  const [deadline, setDeadline] = useState(
    goal?.deadline ?? toIsoDate(addMonths(new Date(), 6)),
  );
  const [deposit, setDeposit] = useState('');
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const share = goal && goal.targetAmount > 0 ? goal.savedAmount / goal.targetAmount : 0;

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
          amount: formatMoney(goal.savedAmount, currency, language),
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

          {mode === 'deposit' && goal ? (
            <>
              <Text style={styles.title}>{goal.title}</Text>
              <Text style={styles.hint}>
                {t('goals.form.summary', {
                  saved: formatMoney(goal.savedAmount, currency, language),
                  target: formatMoney(goal.targetAmount, currency, language),
                  date: formatIsoDate(goal.deadline, language),
                })}
              </Text>
              <ProgressBar value={share} />

              {goal.targetAmount > 0 && goal.savedAmount >= goal.targetAmount ? (
                <Text style={styles.reached}>{t('goals.form.reached')}</Text>
              ) : null}

              <Text style={styles.label}>{t('goals.form.depositLabel')}</Text>
              <View style={styles.depositRow}>
                <TextInput
                  value={deposit}
                  onChangeText={(text) => {
                    setDeposit(text);
                    setError(null);
                  }}
                  placeholder="0,00"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="decimal-pad"
                  style={[styles.input, styles.depositInput]}
                />
                <Button
                  label={t('goals.form.depositAction')}
                  onPress={handleDeposit}
                  style={styles.depositButton}
                />
              </View>

              <Text style={styles.hint}>{t('goals.form.depositHint')}</Text>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <Button
                label={t('goals.form.editAction')}
                variant="outline"
                onPress={() => {
                  setError(null);
                  setMode('form');
                }}
              />

              <Pressable accessibilityRole="button" onPress={onDelete} style={styles.delete}>
                <Text style={styles.deleteLabel}>{t('goals.form.deleteAction')}</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.title}>
                {goal ? t('goals.form.editTitle') : t('goals.form.newTitle')}
              </Text>

              <Text style={styles.label}>{t('goals.form.name')}</Text>
              <TextInput
                value={title}
                onChangeText={(text) => {
                  setTitle(text);
                  setError(null);
                }}
                placeholder={t('goals.form.namePlaceholder')}
                placeholderTextColor={palette.textMuted}
                style={styles.input}
                maxLength={60}
              />

              <Text style={styles.label}>{t('goals.form.target')}</Text>
              <TextInput
                value={target}
                onChangeText={(text) => {
                  setTarget(text);
                  setError(null);
                }}
                placeholder={t('goals.form.targetPlaceholder', { currency })}
                placeholderTextColor={palette.textMuted}
                keyboardType="decimal-pad"
                style={styles.input}
              />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('goals.form.deadlineA11y')}
                onPress={() => setIsCalendarOpen(true)}
                style={({ pressed }) => [styles.deadline, pressed && styles.deadlinePressed]}>
                <Text style={styles.deadlineLabel}>{t('goals.form.deadline')}</Text>
                <Text style={styles.deadlineValue}>{formatIsoDate(deadline, language)}</Text>
              </Pressable>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <View style={styles.actions}>
                <Button
                  label={t('common.cancel')}
                  variant="outline"
                  onPress={onClose}
                  style={styles.action}
                />
                <Button
                  label={t('common.save')}
                  onPress={handleSave}
                  style={styles.action}
                />
              </View>
            </>
          )}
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
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 28,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: palette.background,
    ...softShadow,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginTop: 10,
    borderRadius: 2,
    backgroundColor: palette.border,
  },
  title: {
    color: palette.text,
    fontSize: 20,
    fontWeight: '700',
  },
  hint: {
    color: palette.textMuted,
    fontSize: 13,
  },
  reached: {
    color: palette.success,
    fontSize: 14,
    fontWeight: '600',
  },
  label: {
    color: palette.textMuted,
    fontSize: 13,
  },
  depositRow: {
    flexDirection: 'row',
    gap: 10,
  },
  depositButton: {
    paddingHorizontal: 20,
  },
  input: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: radii.button,
    backgroundColor: palette.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
    color: palette.text,
    fontSize: 16,
  },
  /** Только для строки пополнения: там поле делит место с кнопкой. */
  depositInput: {
    flex: 1,
  },
  deadline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    height: 52,
    paddingHorizontal: 16,
    borderRadius: radii.button,
    backgroundColor: palette.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.border,
  },
  deadlinePressed: {
    opacity: 0.7,
  },
  deadlineLabel: {
    color: palette.textMuted,
    fontSize: 14,
  },
  deadlineValue: {
    color: palette.accent,
    fontSize: 15,
    fontWeight: '600',
  },
  error: {
    color: palette.danger,
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  action: {
    flex: 1,
  },
  delete: {
    alignSelf: 'center',
    paddingVertical: 6,
  },
  deleteLabel: {
    color: palette.danger,
    fontSize: 14,
    fontWeight: '600',
  },
});
