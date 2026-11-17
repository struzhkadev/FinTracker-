import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { MessageDialog } from '@/components/message-dialog';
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
import { toUserMessage } from '@/lib/errors';
import type { Language } from '@/i18n/types';
import { formatMoney } from '@/lib/format';
import { goBackOrHome } from '@/lib/navigation';
import { useAuthStore } from '@/store/auth-store';
import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type GoalFormInput = {
  title: string;
  targetAmount: number;
  deadline: string;
};

/** Кнопка «Добавить новую цель» из макета: зелёная, с плюсом в круге. */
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

/** Карточка цели: срок, накоплено и ожидается, полоса прогресса. */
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
  // Накопленная цель — отдельная зелёная карточка: её видно с первого взгляда.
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

/**
 * Экран «Цели» по макету: карточки с прогрессом и отдельный режим правки.
 *
 * Карандаш в шапке переключает вид: в обычном цель открывается на пополнение,
 * в режиме правки строки становятся списком с удалением и кнопкой «Добавить
 * новую цель» — как во второй рамке макета.
 *
 * Ручки-полоски (≡) из макета не перенесены: порядок целей в документе не
 * хранится, и перетаскивание было бы имитацией.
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
  /** Режим правки: строки с удалением вместо карточек. */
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

  // Цель ищем в списке, а не храним копию: после пополнения шторка и карточка
  // должны показывать уже новую сумму.
  const selected = goals.find((goal) => goal.id === selectedId) ?? null;

  /** Ошибка сохранения — своим диалогом, а не системным окном. */
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  /** Цель, удаление которой подтверждаем. */
  const [pendingDelete, setPendingDelete] = useState<Goal | null>(null);

  function reportFailure(cause: unknown, action: string) {
    // Пользователю — понятный текст, а не сырое сообщение Firebase.
    const title = t('goals.failed', { action });
    setError({ title, message: toUserMessage(cause, title) });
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

    // Передаём прибавку, а не итог: функция сама перечитывает сумму внутри
    // транзакции, поэтому параллельные пополнения не теряются.
    void depositToGoal(uid, selected.id, amount).catch((cause: unknown) =>
      reportFailure(cause, t('goals.action.deposit')),
    );
    closeSheet();
  }

  function performDelete(goal: Goal) {
    setPendingDelete(null);
    if (!uid) return;

    // Шторку закрываем: удалённой цели в списке уже нет, и она бы открылась
    // заново как «новая цель».
    closeSheet();

    void deleteGoal(uid, goal.id).catch((cause: unknown) =>
      reportFailure(cause, t('goals.action.delete')),
    );
  }

  return (
    <SafeAreaView style={styles.flex} edges={['top']}>
      <View style={styles.header}>
        <BackButton onPress={() => goBackOrHome(router)} label={t('common.backA11y')} />
        <Text style={styles.title}>{t('goals.title')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isManaging ? t('goals.doneA11y') : t('goals.editA11y')}
          onPress={() => setIsManaging((value) => !value)}
          hitSlop={10}
          style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
          <Feather name={isManaging ? 'check' : 'edit-2'} size={19} color={design.card} />
        </Pressable>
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
                  <Feather
                    name="menu"
                    size={18}
                    color={isDone ? design.green : design.card}
                  />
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
                    <Feather name="trash-2" size={18} color="#E8544A" />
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
            if (selected) setPendingDelete(selected);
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
  editButton: {
    // Та же плашка, что у кнопки «назад», но белая: синяя иконка на белом.
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: design.surface,
    shadowColor: design.card,
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  pressed: {
    opacity: 0.7,
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 108,
    gap: 10,
  },

  /* ── Карточка цели ─────────────────────────────────────────────────────── */
  card: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: design.surface,
    shadowColor: design.card,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  cardDone: {
    // Достигнутая цель — цвет плитки «+ Доход» на Главной.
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
    color: 'rgba(255,255,255,0.82)',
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
    color: 'rgba(46,76,140,0.7)',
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
    backgroundColor: 'rgba(46,76,140,0.45)',
  },
  verticalDividerDone: {
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  track: {
    height: 4,
    marginTop: 12,
    borderRadius: 2,
    backgroundColor: '#C1D7FC',
    overflow: 'hidden',
  },
  trackDone: {
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  fill: {
    height: 4,
    borderRadius: 2,
    // Недостигнутая цель — тёмно-синяя полоса; достигнутая — белая на зелёной карточке.
    backgroundColor: design.card,
  },
  fillDone: {
    backgroundColor: design.surface,
  },

  /* ── Режим правки ──────────────────────────────────────────────────────── */
  manageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: design.surface,
    shadowColor: design.card,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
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
