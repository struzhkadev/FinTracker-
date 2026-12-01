import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { formatFullDate } from '@/lib/format';
import { design, radii, softShadow } from '@/theme/design';
import { fonts } from '@/theme/fonts';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { MessageDialog } from '@/components/message-dialog';
import { AddSubscriptionSheet } from '@/features/subscriptions/components/add-subscription-sheet';
import { CategoryFilterRow } from '@/features/subscriptions/components/category-filter';
import { PlusIcon } from '@/features/subscriptions/components/icons';
import { SubscriptionCard } from '@/features/subscriptions/components/subscription-card';
import { SummaryCard } from '@/features/subscriptions/components/summary-card';
import {
  filterByCategory,
  isArchived,
  sortSubscriptions,
  summarize,
  type CategoryFilter,
} from '@/features/subscriptions/logic';
import { translateNow, useTranslation } from '@/i18n';
import { toUserMessage } from '@/lib/errors';
import { subscribeToUserProfile } from '@/features/user/user-document';
import {
  createSubscription,
  deleteSubscription,
  subscribeToSubscriptions,
  updateSubscription,
  type SubscriptionPatch,
} from '@/features/subscriptions/repository';
import type {
  NewSubscription,
  Subscription,
} from '@/features/subscriptions/types';

const CONTENT_PADDING = 18;

export default function SubscriptionsScreen() {
  const { t, language } = useTranslation();
  const router = useRouter();
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  const [items, setItems] = useState<Subscription[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currency, setCurrency] = useState('BYN');
  const [loadedUid, setLoadedUid] = useState<string | null>(null);

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [pendingCancel, setPendingCancel] = useState<Subscription | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Subscription | null>(null);
  const [addSession, setAddSession] = useState(0);

  const [swipeResetKey, setSwipeResetKey] = useState(0);
  const [flyOutId, setFlyOutId] = useState<string | null>(null);
  const pendingFlyOut = useRef<{ id: string; action: 'cancel' | 'delete' } | null>(null);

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
        setLoadError(toUserMessage(error, translateNow('subscriptions.loadError')));
        setLoadedUid(uid);
      },
    );

    return unsubscribe;
  }, [uid]);

  useEffect(() => {
    if (!uid) return;

    return subscribeToUserProfile(uid, (snapshot) => {
      setCurrency(snapshot.profile?.currency ?? 'BYN');
    });
  }, [uid]);

  const isLoading = uid !== null && loadedUid !== uid;

  const summary = useMemo(() => summarize(items), [items]);

  const visible = useMemo(() => {
    const inArchive = items.filter((item) => isArchived(item, now));
    const active = items.filter((item) => !isArchived(item, now));
    const scoped = category === 'archive' ? inArchive : filterByCategory(active, category);

    return sortSubscriptions(scoped);
  }, [items, category, now]);

  const appearKey = category;

  const [error, setError] = useState<{ title: string; message: string } | null>(null);

  function reportFailure(cause: unknown, action: string) {
    const title = t('subscriptions.failed', { action });
    setError({ title, message: toUserMessage(cause, title) });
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
    setPendingCancel(subscription);
  }

  function handleDelete(subscription: Subscription) {
    setPendingDelete(subscription);
  }

  function keepSubscription() {
    setPendingCancel(null);
    setPendingDelete(null);
    setSwipeResetKey((value) => value + 1);
  }

  function startFlyOut(id: string, action: 'cancel' | 'delete') {
    pendingFlyOut.current = { id, action };
    setPendingCancel(null);
    setPendingDelete(null);
    setFlyOutId(id);
  }

  function confirmPendingAction() {
    const target = pendingFlyOut.current;
    pendingFlyOut.current = null;
    setFlyOutId(null);
    setSwipeResetKey((value) => value + 1);
    if (!target) return;

    if (target.action === 'delete') {
      if (!uid) return;
      void deleteSubscription(uid, target.id).catch((cause: unknown) =>
        reportFailure(cause, t('subscriptions.action.delete')),
      );
      return;
    }

    void patch(
      target.id,
      { isCancelled: true, isPaused: false },
      t('subscriptions.action.cancel'),
    );
  }

  const isAdding = addSession > 0;

  function openAddSheet() {
    setAddSession((value) => value + 1);
  }

  const hasItems = items.length > 0;

  return (
    <>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <FlatList
          data={visible}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          extraData={{ appearKey, swipeResetKey, flyOutId, currency }}
          ListHeaderComponent={
            <View style={styles.headerBlock}>
              <View style={styles.titleRow}>
                <Text style={styles.title}>{t('tabs.subscriptions')}</Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('subscriptions.add')}
                  onPress={openAddSheet}
                  style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
                  <PlusIcon size={22} color={design.card} />
                </Pressable>
              </View>

              <SummaryCard
                activeCount={summary.activeCount}
                monthlyTotal={summary.monthlyTotal}
                currency={currency}
              />

              {hasItems ? (
                <CategoryFilterRow
                  category={category}
                  onCategoryChange={setCategory}
                  inset={CONTENT_PADDING}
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
              resetKey={swipeResetKey}
              flyOutId={flyOutId}
              onFlyOutFinished={confirmPendingAction}
              onPress={(subscription) => router.push({ pathname: '/subscription-profile', params: { id: subscription.id } })}
              onCancel={handleCancel}
              onDelete={handleDelete}
            />
          )}
          ListEmptyComponent={
            isLoading ? (
              <View style={styles.stateBlock}>
                <ActivityIndicator color={design.card} />
                <Text style={styles.stateText}>{t('subscriptions.loading')}</Text>
              </View>
            ) : loadError ? (
              <View style={styles.stateBlock}>
                <Text style={styles.stateTitle}>{t('subscriptions.loadError')}</Text>
                <Text style={styles.stateText}>{loadError}</Text>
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
        />
      </SafeAreaView>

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
          if (pendingCancel) startFlyOut(pendingCancel.id, 'cancel');
        }}
        onCancel={keepSubscription}
      />

      <ConfirmDialog
        visible={pendingDelete !== null}
        title={t('subscriptions.deleteTitle')}
        message={
          pendingDelete
            ? t('subscriptions.deleteText', { name: pendingDelete.name })
            : ''
        }
        confirmLabel={t('subscriptions.deleteConfirm')}
        cancelLabel={t('subscriptions.keep')}
        destructive
        onConfirm={() => {
          if (pendingDelete) startFlyOut(pendingDelete.id, 'delete');
        }}
        onCancel={keepSubscription}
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
          currency={currency}
          onClose={() => setAddSession(0)}
          onSubmit={async (input: NewSubscription) => {
            if (!uid) throw new Error(t('subscriptions.noSession'));
            void createSubscription(uid, input).catch((cause: unknown) =>
              reportFailure(cause, t('subscriptions.action.create')),
            );
          }}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    paddingHorizontal: CONTENT_PADDING,
    paddingBottom: 108,
  },
  headerBlock: {
    gap: 22,
    paddingTop: 6,
    paddingBottom: 20,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 10,
  },
  title: {
    flexShrink: 1,
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 30,
  },
  addButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    backgroundColor: design.surface,
    ...softShadow,
  },
  pressed: {
    opacity: 0.6,
  },
  stateBlock: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 28,
    paddingHorizontal: 16,
  },
  stateTitle: {
    color: design.ink,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  stateText: {
    color: design.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  empty: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 28,
    paddingHorizontal: 18,
  },
  emptyTitle: {
    color: design.ink,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  emptyText: {
    color: design.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: 10,
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: radii.button,
    backgroundColor: design.card,
  },
  emptyButtonLabel: {
    color: design.surface,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
});
