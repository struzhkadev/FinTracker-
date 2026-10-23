import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuthStore } from '@/store/auth-store';
import { formatDayAndMonth, formatDays, formatFullDate } from '@/lib/format';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { ActionDialog } from '@/components/action-dialog';
import { MessageDialog } from '@/components/message-dialog';
import { AddSubscriptionSheet } from '@/features/subscriptions/components/add-subscription-sheet';
import { CategoryFilterRow } from '@/features/subscriptions/components/category-filter';
import { DetailsSheet } from '@/features/subscriptions/components/details-sheet';
import { ChevronLeftIcon, PlusIcon } from '@/features/subscriptions/components/icons';
import { SubscriptionCard } from '@/features/subscriptions/components/subscription-card';
import { SummaryCard } from '@/features/subscriptions/components/summary-card';
import { TipCard } from '@/features/subscriptions/components/tip-card';
import {
  DEFAULT_SORT,
  buildTip,
  filterByCategory,
  isArchived,
  sortSubscriptions,
  summarize,
  type CategoryFilter,
  type SortMode,
} from '@/features/subscriptions/logic';
import { useTranslation } from '@/i18n';
import { palette, radii, softShadow } from '@/features/subscriptions/palette';
import { subscribeToExpenses } from '@/features/expenses/repository';
import type { Expense } from '@/features/expenses/types';
import { subscribeToUserProfile } from '@/features/user/user-document';
import { datesAfterResume } from '@/features/subscriptions/charges';
import {
  createSubscription,
  deleteSubscription,
  subscribeToSubscriptions,
  updateSubscription,
  type SubscriptionPatch,
} from '@/features/subscriptions/repository';
import type {
  NewSubscription,
  ReminderDays,
  Subscription,
  SubscriptionNote,
} from '@/features/subscriptions/types';

/** Сколько дней добавляем к дате списания в быстрых вариантах. */
const DATE_SHIFT_OPTIONS = [3, 7] as const;

/**
 * Экран «Подписки».
 *
 * Данные живут в Firestore: `users/{uid}/subscriptions/{id}`. Экран только
 * читает их через подписку и передаёт изменения в repository.ts — поэтому
 * список переживает и перезапуск приложения, и выход на главный экран.
 */
export default function SubscriptionsScreen() {
  const router = useRouter();
  const { t, language } = useTranslation();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [items, setItems] = useState<Subscription[]>([]);
  // Списания подписок из журнала расходов: из них собирается история платежей.
  const [payments, setPayments] = useState<Expense[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  /** Валюта профиля: до этого экран был единственным с зашитым BYN. */
  const [currency, setCurrency] = useState('BYN');
  // Для какого пользователя данные уже пришли. Загрузку выводим из этого,
  // а не выставляем флаг внутри эффекта: setState в теле эффекта вызывает
  // каскадные рендеры (правило react-hooks/set-state-in-effect).
  const [loadedUid, setLoadedUid] = useState<string | null>(null);

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [sort, setSort] = useState<SortMode>(DEFAULT_SORT);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** Подписка, отмену которой подтверждаем. */
  const [pendingCancel, setPendingCancel] = useState<Subscription | null>(null);
  // Номер открытия формы: 0 — закрыта. Счётчик (а не флаг) нужен, чтобы форма
  // монтировалась заново на каждое открытие и не «запоминала» прошлый ввод.
  const [addSession, setAddSession] = useState(0);

  // «Сейчас» обновляем вместе с данными: подписи вида «Осталось 12 дней» должны
  // считаться от текущей даты, но не пересчитываться на каждом рендере.
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!uid) return;

    const unsubscribe = subscribeToSubscriptions(
      uid,
      (next) => {
        setItems(next);
        setNow(new Date());
        setLoadError(null);
        setLoadedUid(uid);
      },
      (error) => {
        setLoadError(error.message);
        setLoadedUid(uid);
      },
    );

    return unsubscribe;
  }, [uid]);

  // Журнал списаний: история платежей в деталях подписки собирается из него.
  useEffect(() => {
    if (!uid) return;

    return subscribeToExpenses(uid, setPayments);
  }, [uid]);

  // Валюта берётся из профиля: раньше экран показывал BYN при любых настройках.
  useEffect(() => {
    if (!uid) return;

    return subscribeToUserProfile(uid, (snapshot) => {
      setCurrency(snapshot.profile?.currency ?? 'BYN');
    });
  }, [uid]);

  const isLoading = uid !== null && loadedUid !== uid;

  // История платежей выбранной подписки: только её списания, свежие сверху.
  const selectedPayments = useMemo(
    () =>
      payments
        .filter((payment) => payment.subscriptionId !== null && payment.subscriptionId === selectedId)
        .sort((left, right) => right.spentAt.getTime() - left.spentAt.getTime()),
    [payments, selectedId],
  );

  // Сводка считается по всему списку, а не по видимой части: это состояние счёта.
  const summary = useMemo(() => summarize(items), [items]);

  /**
   * Видимый список: архив отдельно, остальное — по категории.
   *
   * В обычных категориях архивных подписок нет: платить по ним нечего. Чипс
   * «Архив» показывает ровно их — отменённые, у которых доступ уже закончился.
   */
  const visible = useMemo(() => {
    const inArchive = items.filter((item) => isArchived(item, now));
    const active = items.filter((item) => !isArchived(item, now));
    const scoped = category === 'archive' ? inArchive : filterByCategory(active, category);

    return sortSubscriptions(scoped, sort);
  }, [items, category, sort, now]);

  const tip = useMemo(
    () => buildTip(items, now, currency, language),
    [items, now, currency, language],
  );

  // Выбранную подписку ищем в items, а не храним копию: после отмены или паузы
  // окно деталей должно показывать уже новое состояние.
  const selected = items.find((item) => item.id === selectedId) ?? null;

  const appearKey = `${category}:${sort}`;

  /** Ошибка сохранения — своим диалогом, а не системным окном. */
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  /** Подписка, дату которой переносим. */
  const [pendingShift, setPendingShift] = useState<Subscription | null>(null);
  /** Справка «как считается совет». */
  const [isTipInfoOpen, setIsTipInfoOpen] = useState(false);

  function reportFailure(cause: unknown, action: string) {
    const message = cause instanceof Error ? cause.message : String(cause);
    setError({ title: t('subscriptions.failed', { action }), message });
  }

  async function patch(id: string, changes: SubscriptionPatch, action: string) {
    if (!uid) return;
    try {
      await updateSubscription(uid, id, changes);
    } catch (cause) {
      reportFailure(cause, action);
    }
  }

  function handleCancel(subscription: Subscription) {
    // Спрашиваем подтверждение: свайп легко сделать случайно, а отмена
    // останавливает списания. Вернуть можно только новой подпиской.
    setPendingCancel(subscription);
  }

  function promptChangeDate(subscription: Subscription) {
    setPendingShift(subscription);
  }

  function shiftDate(subscription: Subscription, days: number) {
    const nextPaymentAt = new Date(subscription.nextPaymentAt);
    nextPaymentAt.setDate(nextPaymentAt.getDate() + days);
    const endsAt = new Date(subscription.endsAt);
    endsAt.setDate(endsAt.getDate() + days);
    setPendingShift(null);
    void patch(subscription.id, { nextPaymentAt, endsAt }, t('subscriptions.action.changeDate'));
  }

  const isAdding = addSession > 0;

  function openAddSheet() {
    setAddSession((value) => value + 1);
  }

  function goBack() {
    // Экран можно открыть и по прямой ссылке — тогда возвращаться некуда.
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  function showTipDetails() {
    setIsTipInfoOpen(true);
  }

  const hasItems = items.length > 0;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        // Ключ анимации: при смене фильтра или сортировки карточки появляются заново.
        extraData={appearKey}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.titleBlock}>
              <View style={styles.headerRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.backA11y')}
                  onPress={goBack}
                  style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
                  <ChevronLeftIcon size={30} color={palette.text} />
                </Pressable>

                <Text style={styles.title}>{t('tabs.subscriptions')}</Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('subscriptions.add')}
                  onPress={openAddSheet}
                  style={({ pressed }) => [
                    styles.iconButton,
                    styles.addButton,
                    pressed && styles.pressed,
                  ]}>
                  <PlusIcon size={26} color={palette.accent} />
                </Pressable>
              </View>

              <Text style={styles.subtitle}>{t('subscriptions.subtitle')}</Text>
            </View>

            <SummaryCard
              activeCount={summary.activeCount}
              monthlyTotal={summary.monthlyTotal}
              currency={currency}
            />

            {/* Фильтры и сортировка нужны только когда есть что фильтровать. */}
            {hasItems ? (
              <CategoryFilterRow
                category={category}
                onCategoryChange={setCategory}
                sort={sort}
                onSortChange={setSort}
              />
            ) : null}
          </View>
        }
        renderItem={({ item, index }) => (
          <SubscriptionCard
            subscription={item}
            now={now}
            currency={currency}
            appearKey={appearKey}
            index={index}
            onPress={(subscription) => setSelectedId(subscription.id)}
            onCancel={handleCancel}
            onChangeDate={promptChangeDate}
          />
        )}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.stateBlock}>
              <ActivityIndicator color={palette.accent} />
              <Text style={styles.stateText}>{t('subscriptions.loading')}</Text>
            </View>
          ) : loadError ? (
            <View style={styles.stateBlock}>
              <Text style={styles.stateTitle}>{t('subscriptions.loadError')}</Text>
              <Text style={styles.stateText}>{loadError}</Text>
              {/permission|insufficient/i.test(loadError) ? (
                <Text style={styles.stateHint}>
                  {t('subscriptions.rulesHint')}
                  {'\n'}firebase deploy --only firestore:rules
                </Text>
              ) : null}
            </View>
          ) : category === 'archive' ? (
            <View style={styles.stateBlock}>
              <Text style={styles.stateTitle}>{t('subscriptions.archiveEmptyTitle')}</Text>
              <Text style={styles.stateText}>{t('subscriptions.archiveEmptyText')}</Text>
            </View>
          ) : category === 'all' ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>{t('subscriptions.emptyTitle')}</Text>
              <Text style={styles.emptyText}>{t('subscriptions.emptyText')}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={openAddSheet}
                style={({ pressed }) => [styles.emptyButton, pressed && styles.pressed]}>
                <Text style={styles.emptyButtonLabel}>{t('subscriptions.add')}</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>{t('subscriptions.filterEmptyTitle')}</Text>
              <Text style={styles.emptyText}>{t('subscriptions.filterEmptyText')}</Text>
            </View>
          )
        }
        ListFooterComponent={
          visible.length > 0 ? (
            <View style={styles.footer}>
              <TipCard text={tip} onLearnMore={showTipDetails} />
            </View>
          ) : null
        }
      />

      <DetailsSheet
        subscription={selected}
        payments={selectedPayments}
        currency={currency}
        now={now}
        onClose={() => setSelectedId(null)}
        onCancelSubscription={(id) => {
          void patch(id, { isCancelled: true, isPaused: false }, t('subscriptions.action.cancel'));
          setSelectedId(null);
        }}
        onDeleteSubscription={(id) => {
          setSelectedId(null);
          if (!uid) return;
          void deleteSubscription(uid, id).catch((cause: unknown) =>
            reportFailure(cause, t('subscriptions.action.delete')),
          );
        }}
        onTogglePause={(id) => {
          const target = items.find((item) => item.id === id);
          if (!target) return;

          if (!target.isPaused) {
            void patch(id, { isPaused: true }, t('subscriptions.action.pause'));
            return;
          }

          // Возобновление: за время паузы дата уехала в прошлое, и планировщик
          // выписал бы расход за каждый пропущенный период. Переносим даты вперёд.
          const dates = datesAfterResume(target, new Date());
          void patch(
            id,
            { isPaused: false, ...(dates ?? {}) },
            t('subscriptions.action.resume'),
          );
        }}
        onNoteChange={(id, note: SubscriptionNote) => {
          void patch(id, { note }, t('subscriptions.action.note'));
        }}
        onReminderChange={(id, days: ReminderDays) => {
          void patch(id, { reminderDays: days }, t('subscriptions.action.reminder'));
        }}
      />

      <ConfirmDialog
        visible={pendingCancel !== null}
        title={t('subscriptions.cancelTitle')}
        message={
          pendingCancel
            ? t('subscriptions.cancelText', {
                name: pendingCancel.name,
                date: formatFullDate(pendingCancel.endsAt, language),
              })
            : ''
        }
        confirmLabel={t('subscriptions.cancelConfirm')}
        cancelLabel={t('subscriptions.keep')}
        destructive
        onConfirm={() => {
          if (pendingCancel) {
            void patch(
              pendingCancel.id,
              { isCancelled: true, isPaused: false },
              t('subscriptions.action.cancel'),
            );
          }
          setPendingCancel(null);
        }}
        onCancel={() => setPendingCancel(null)}
      />

      <ActionDialog
        visible={pendingShift !== null}
        title={t('subscriptions.changeDateTitle')}
        message={
          pendingShift
            ? t('subscriptions.changeDateText', {
                name: pendingShift.name,
                date: formatDayAndMonth(pendingShift.nextPaymentAt, language),
              })
            : ''
        }
        actions={DATE_SHIFT_OPTIONS.map((days) => ({
          key: `shift_${days}`,
          label: t('subscriptions.shiftDays', { days: formatDays(days, language) }),
          onPress: () => {
            if (pendingShift) shiftDate(pendingShift, days);
          },
        }))}
        onClose={() => setPendingShift(null)}
      />

      <MessageDialog
        visible={isTipInfoOpen}
        title={t('subscriptions.tipHowTitle')}
        message={t('subscriptions.tipHowText')}
        onClose={() => setIsTipInfoOpen(false)}
      />

      <MessageDialog
        visible={error !== null}
        title={error?.title ?? ''}
        message={error?.message ?? ''}
        onClose={() => setError(null)}
      />

      {isAdding ? (
        <AddSubscriptionSheet
          key={addSession}
          onClose={() => setAddSession(0)}
          onSubmit={async (input: NewSubscription) => {
            if (!uid) throw new Error(t('subscriptions.noSession'));
            // Серверное подтверждение не ждём. Firestore завершает промис setDoc
            // только после ответа сервера: без сети запись остаётся в локальной
            // очереди, промис не завершается — и окно висело на «Сохраняем…».
            // Локально запись применяется сразу, список обновится по подписке.
            void createSubscription(uid, input).catch((cause: unknown) =>
              reportFailure(cause, t('subscriptions.action.create')),
            );
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  headerBlock: {
    gap: 16,
    paddingTop: 8,
    paddingBottom: 18,
  },
  titleBlock: {
    gap: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
  },
  addButton: {
    backgroundColor: palette.card,
    ...softShadow,
  },
  pressed: {
    opacity: 0.6,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    color: palette.text,
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    textAlign: 'center',
    color: palette.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  stateBlock: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 28,
    paddingHorizontal: 16,
  },
  stateTitle: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '600',
  },
  stateText: {
    color: palette.textMuted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  stateHint: {
    marginTop: 4,
    color: palette.accent,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  empty: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 28,
    paddingHorizontal: 18,
    borderRadius: radii.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: palette.border,
  },
  emptyTitle: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '700',
  },
  emptyText: {
    color: palette.textMuted,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: 10,
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: radii.button,
    backgroundColor: palette.accent,
  },
  emptyButtonLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    paddingTop: 6,
  },
});
