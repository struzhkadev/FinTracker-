import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { OfflineBadge } from '@/components/offline-badge';
import {
  createGoal,
  deleteGoal,
  depositToGoal,
  subscribeToGoals,
  updateGoal,
} from '@/features/finance/collections';
import { formatIsoDate, type Goal } from '@/features/finance/model';
import { GoalSheet } from '@/features/goals/components/goal-sheet';
import { subscribeToUserProfile } from '@/features/user/user-document';
import { useTranslation } from '@/i18n';
import type { Language } from '@/i18n/types';
import { toUserMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/format';
import { goBackOrHome } from '@/lib/navigation';
import { useAuthStore } from '@/store/auth-store';
import { reportSyncError } from '@/store/sync-error-store';
import { cardShadow, design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type GoalFormInput = {
  title: string;
  targetAmount: number;
  deadline: string;
};

function AddGoalButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
      <Text style={styles.addLabel}>{label}</Text>
      <Feather name="plus-circle" size={22} color={design.surface} />
    </Pressable>
  );
}

function GoalCard({
  goal,
  language,
  onPress,
  label,
}: {
  goal: Goal;
  language: Language;
  onPress: () => void;
  label: string;
}) {
  const { t } = useTranslation();
  const share = goal.targetAmount > 0 ? Math.min(1, goal.savedAmount / goal.targetAmount) : 0;
  const isDone = goal.targetAmount > 0 && goal.savedAmount >= goal.targetAmount;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        isDone && styles.cardDone,
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.cardTitle, isDone && styles.onCard]} numberOfLines={1}>
        {goal.title}
        <OfflineBadge />
      </Text>
      <Text style={[styles.cardDeadline, isDone && styles.onCard]}>
        {t('goals.until', { date: formatIsoDate(goal.deadline, language) })}
      </Text>

      <View style={styles.amountsRow}>
        <View style={styles.amountColumn}>
          <Text style={[styles.amountLabel, isDone && styles.onCardMuted]}>
            {t('goals.saved')}
          </Text>
          <Text style={[styles.amountValue, isDone && styles.onCard]} numberOfLines={1}>
            {formatMoney(goal.savedAmount, goal.currency, language)}
          </Text>
        </View>

        <View style={[styles.verticalDivider, isDone && styles.verticalDividerDone]} />

        <View style={[styles.amountColumn, styles.amountColumnRight]}>
          <Text style={[styles.amountLabel, isDone && styles.onCardMuted]}>
            {t('goals.expected')}
          </Text>
          <Text style={[styles.amountValue, isDone && styles.onCard]} numberOfLines={1}>
            {formatMoney(goal.targetAmount, goal.currency, language)}
          </Text>
        </View>
      </View>

      <View style={[styles.track, isDone && styles.trackDone]}>
        <View
          style={[
            styles.fill,
            isDone && styles.fillDone,
            { width: `${Math.round(share * 100)}%` },
          ]}
        />
      </View>
    </Pressable>
  );
}

export default function GoalsScreen() {
  const router = useRouter();
  const { t, language } = useTranslation();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [goals, setGoals] = useState<Goal[]>([]);
  const [currency, setCurrency] = useState('BYN');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isManaging, setIsManaging] = useState(false);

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

  const selected = goals.find((goal) => goal.id === selectedId) ?? null;

  const [pendingDelete, setPendingDelete] = useState<Goal | null>(null);

  function reportFailure(cause: unknown, action: string) {
    const title = t('goals.failed', { action });
    reportSyncError(toUserMessage(cause, title), title);
  }

  function closeSheet() {
    setIsSheetOpen(false);
    setSelectedId(null);
  }

  function openCreate() {
    setSelectedId(null);
    setIsSheetOpen(true);
  }

  function handleCreate(input: GoalFormInput) {
    if (!uid) return;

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

    void depositToGoal(uid, selected.id, amount).catch((cause: unknown) =>
      reportFailure(cause, t('goals.action.deposit')),
    );
    closeSheet();
  }

  function performDelete(goal: Goal) {
    setPendingDelete(null);
    if (!uid) return;

    void deleteGoal(uid, goal.id).catch((cause: unknown) =>
      reportFailure(cause, t('goals.action.delete')),
    );
  }

  return (
    <SafeAreaView style={styles.flex} edges={['top']}>
      <View style={styles.header}>
        <BackButton onPress={() => goBackOrHome(router)} label={t('common.backA11y')} />
        <Text style={styles.title}>{t('goals.title')}</Text>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('goals.addNew')}
            onPress={openCreate}
            hitSlop={10}
            style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
            <Feather name="plus" size={19} color={design.card} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isManaging ? t('goals.doneA11y') : t('goals.editA11y')}
            onPress={() => setIsManaging((value) => !value)}
            hitSlop={10}
            style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
            <Feather name={isManaging ? 'check' : 'edit-2'} size={19} color={design.card} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {goals.length === 0 ? (
          <>
            <EmptyState title={t('goals.emptyTitle')} description={t('goals.emptyText')} />
            <AddGoalButton label={t('goals.addNew')} onPress={openCreate} />
          </>
        ) : isManaging ? (
          <>
            {goals.map((goal) => {
              const isDone = goal.targetAmount > 0 && goal.savedAmount >= goal.targetAmount;

              return (
                <View key={goal.id} style={styles.manageRow}>
                  <Text
                    style={[styles.manageLabel, isDone && styles.manageLabelDone]}
                    numberOfLines={1}>
                    {goal.title}
                  </Text>

                  {isDone ? <Feather name="check" size={18} color={design.green} /> : null}

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('goals.deleteA11y', { title: goal.title })}
                    onPress={() => setPendingDelete(goal)}
                    hitSlop={10}
                    style={({ pressed }) => [styles.trash, pressed && styles.pressed]}>
                    <Feather name="trash-2" size={18} color={design.red} />
                  </Pressable>
                </View>
              );
            })}

            <AddGoalButton label={t('goals.addNew')} onPress={openCreate} />
          </>
        ) : (
          goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              language={language}
              label={t('goals.openA11y', { title: goal.title })}
              onPress={() => {
                setSelectedId(goal.id);
                setIsSheetOpen(true);
              }}
            />
          ))
        )}
      </ScrollView>

      {isSheetOpen ? (
        <GoalSheet
          goal={selected}
          currency={currency}
          onClose={closeSheet}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
          onDeposit={handleDeposit}
          onDelete={() => {
            const target = selected;
            if (!target) return;
            closeSheet();
            setPendingDelete(target);
          }}
        />
      ) : null}

      <ConfirmDialog
        visible={pendingDelete !== null}
        title={t('goals.deleteTitle')}
        message={pendingDelete ? t('goals.deleteText', { title: pendingDelete.title }) : ''}
        confirmLabel={t('goals.deleteConfirm')}
        cancelLabel={t('goals.deleteKeep')}
        destructive
        onConfirm={() => {
          if (pendingDelete) performDelete(pendingDelete);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 16,
  },
  title: {
    flex: 1,
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 28,
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.surface,
    ...cardShadow,
  },
  pressed: {
    opacity: 0.7,
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 108,
    gap: 10,
  },

  card: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: design.surface,
    ...cardShadow,
  },
  cardDone: {
    backgroundColor: design.green,
  },
  cardTitle: {
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  cardDeadline: {
    marginTop: 4,
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  onCard: {
    color: design.surface,
  },
  onCardMuted: {
    color: design.onCardMuted,
  },
  amountsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 12,
  },
  amountColumn: {
    flex: 1,
    gap: 3,
  },
  amountColumnRight: {
    alignItems: 'flex-end',
  },
  amountLabel: {
    color: design.navyMuted,
    fontFamily: fonts.medium,
    fontSize: 11.5,
  },
  amountValue: {
    color: design.card,
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  verticalDivider: {
    width: 1,
    alignSelf: 'stretch',
    marginVertical: 2,
    backgroundColor: design.border,
  },
  verticalDividerDone: {
    backgroundColor: design.onCardFaint,
  },
  track: {
    height: 4,
    marginTop: 12,
    borderRadius: 2,
    backgroundColor: design.ringTrack,
    overflow: 'hidden',
  },
  trackDone: {
    backgroundColor: design.onCardFaint,
  },
  fill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: design.card,
  },
  fillDone: {
    backgroundColor: design.surface,
  },

  manageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: design.surface,
    ...cardShadow,
  },
  manageLabel: {
    flex: 1,
    color: design.card,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  manageLabelDone: {
    color: design.green,
  },
  trash: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 50,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: design.green,
  },
  addLabel: {
    flex: 1,
    color: design.surface,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
});
