import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { MessageDialog } from '@/components/message-dialog';
import { EmptyState } from '@/components/empty-state';
import { ProgressBar } from '@/components/progress-bar';
import {
  createGoal,
  deleteGoal,
  depositToGoal,
  subscribeToGoals,
  updateGoal,
} from '@/features/finance/collections';
import { daysUntil, formatIsoDate, type Goal } from '@/features/finance/model';
import { GoalSheet } from '@/features/goals/components/goal-sheet';
import { subscribeToUserProfile } from '@/features/user/user-document';
import { useTranslation } from '@/i18n';
import { formatDays, formatMoney } from '@/lib/format';
import { goBackOrHome } from '@/lib/navigation';
import { useAuthStore } from '@/store/auth-store';
import { palette, radii, softShadow } from '@/theme/palette';

type GoalFormInput = {
  title: string;
  targetAmount: number;
  deadline: string;
};

/**
 * Цели накоплений: список, создание, пополнение и удаление.
 *
 * До этого цели можно было завести только в онбординге — одну и без
 * возможности пополнять. Здесь ими управляют в любой момент, а «Отложено
 * в целях» на Балансе считается по этим же документам.
 */
export default function GoalsScreen() {
  const router = useRouter();
  const { t, language } = useTranslation();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [goals, setGoals] = useState<Goal[]>([]);
  const [currency, setCurrency] = useState('BYN');
  /** null в паре с открытой шторкой — создание новой цели. */
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  useEffect(() => {
    if (!uid) return;

    const unsubscribers = [
      subscribeToGoals(uid, setGoals),
      subscribeToUserProfile(uid, (snapshot) => setCurrency(snapshot.profile?.currency ?? 'BYN')),
    ];

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [uid]);

  // Цель ищем в списке, а не храним копию: после пополнения шторка и карточка
  // должны показывать уже новую сумму.
  const selected = goals.find((goal) => goal.id === selectedId) ?? null;

  const savedTotal = goals.reduce(
    (sum, goal) => sum + (goal.currency === currency ? goal.savedAmount : 0),
    0,
  );

  /** Ошибка сохранения — своим диалогом, а не системным окном. */
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  /** Цель, удаление которой подтверждаем. */
  const [pendingDelete, setPendingDelete] = useState<Goal | null>(null);

  function reportFailure(cause: unknown, action: string) {
    const message = cause instanceof Error ? cause.message : String(cause);
    setError({ title: t('goals.failed', { action }), message });
  }

  function closeSheet() {
    setIsSheetOpen(false);
    setSelectedId(null);
  }

  function handleCreate(input: GoalFormInput) {
    if (!uid) return;

    // Подтверждения сервера не ждём: офлайн запись уходит в локальную очередь,
    // а цель появляется в списке сразу — по локальному кэшу.
    void createGoal(uid, { ...input, currency }).catch((cause: unknown) =>
      reportFailure(cause, t('goals.action.save')),
    );
    closeSheet();
  }

  function handleUpdate(input: GoalFormInput) {
    if (!uid || !selected) return;

    void updateGoal(uid, selected.id, input).catch((cause: unknown) =>
      reportFailure(cause, t('goals.action.update')),
    );
    closeSheet();
  }

  function handleDeposit(amount: number) {
    if (!uid || !selected) return;

    // Итоговую сумму считаем здесь: правила Firestore требуют, чтобы
    // savedAmount был числом, поэтому increment не подходит.
    void depositToGoal(uid, selected.id, selected.savedAmount + amount).catch((cause: unknown) =>
      reportFailure(cause, t('goals.action.deposit')),
    );
    closeSheet();
  }

  function handleDelete() {
    if (!uid || !selected) return;

    // Спрашиваем подтверждение своим окном: удаление необратимо.
    setPendingDelete(selected);
  }

  function performDelete(goal: Goal) {
    setPendingDelete(null);
    if (!uid) return;

    void deleteGoal(uid, goal.id).catch((cause: unknown) =>
      reportFailure(cause, t('goals.action.delete')),
    );
    closeSheet();
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => goBackOrHome(router)}
          style={styles.back}>
          <Text style={styles.backText}>{t('common.back')}</Text>
        </Pressable>
        <Text style={styles.title}>{t('goals.title')}</Text>
        {goals.length > 0 ? (
          <Text style={styles.subtitle}>
            {t('goals.savedTotal', { amount: formatMoney(savedTotal, currency, language) })}
          </Text>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {goals.length > 0 ? (
          <View style={styles.list}>
            {goals.map((goal) => {
              const share = goal.targetAmount > 0 ? goal.savedAmount / goal.targetAmount : 0;
              const left = daysUntil(goal.deadline);

              return (
                <Pressable
                  key={goal.id}
                  accessibilityRole="button"
                  accessibilityLabel={t('goals.openA11y', { title: goal.title })}
                  onPress={() => {
                    setSelectedId(goal.id);
                    setIsSheetOpen(true);
                  }}
                  style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {goal.title}
                    </Text>
                    <Text style={styles.cardDeadline}>
                      {t('goals.deadline', { date: formatIsoDate(goal.deadline, language) })}
                    </Text>
                  </View>

                  <ProgressBar value={share} />

                  <Text style={styles.cardMeta}>
                    {t('goals.progress', {
                      saved: formatMoney(goal.savedAmount, goal.currency, language),
                      target: formatMoney(goal.targetAmount, goal.currency, language),
                    })}
                    {goal.targetAmount > 0 && goal.savedAmount >= goal.targetAmount
                      ? t('goals.reached')
                      : left > 0
                        ? t('goals.daysLeft', { days: formatDays(left, language) })
                        : t('goals.overdue')}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <EmptyState title={t('goals.emptyTitle')} description={t('goals.emptyText')} />
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setSelectedId(null);
            setIsSheetOpen(true);
          }}
          style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}>
          <Text style={styles.addLabel}>{t('goals.add')}</Text>
        </Pressable>
      </ScrollView>

      {isSheetOpen ? (
        <GoalSheet
          goal={selected}
          currency={currency}
          onClose={closeSheet}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
          onDeposit={handleDeposit}
          onDelete={handleDelete}
        />
      ) : null}

      <ConfirmDialog
        visible={pendingDelete !== null}
        title={t('goals.deleteTitle')}
        message={
          pendingDelete ? t('goals.deleteText', { title: pendingDelete.title }) : ''
        }
        confirmLabel={t('goals.deleteConfirm')}
        cancelLabel={t('goals.deleteKeep')}
        destructive
        onConfirm={() => {
          if (pendingDelete) performDelete(pendingDelete);
        }}
        onCancel={() => setPendingDelete(null)}
      />

      <MessageDialog
        visible={error !== null}
        title={error?.title ?? ''}
        message={error?.message ?? ''}
        onClose={() => setError(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.background,
  },
  header: {
    gap: 4,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  back: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  backText: {
    color: palette.accent,
    fontSize: 15,
    fontWeight: '600',
  },
  title: {
    color: palette.text,
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    color: palette.textMuted,
    fontSize: 14,
  },
  content: {
    gap: 20,
    padding: 16,
    paddingBottom: 32,
  },
  list: {
    gap: 12,
  },
  card: {
    gap: 10,
    padding: 16,
    borderRadius: radii.card,
    backgroundColor: palette.card,
    ...softShadow,
  },
  cardPressed: {
    opacity: 0.85,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardTitle: {
    flex: 1,
    color: palette.text,
    fontSize: 16,
    fontWeight: '600',
  },
  cardDeadline: {
    color: palette.textMuted,
    fontSize: 13,
  },
  cardMeta: {
    color: palette.textMuted,
    fontSize: 13,
  },
  addButton: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    backgroundColor: palette.accent,
    ...softShadow,
  },
  addButtonPressed: {
    opacity: 0.85,
  },
  addLabel: {
    color: palette.card,
    fontSize: 16,
    fontWeight: '600',
  },
});
