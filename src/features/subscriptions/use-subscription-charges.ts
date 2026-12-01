import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { createSubscriptionCharge } from '@/features/expenses/repository';
import { translateNow } from '@/i18n';
import { toUserMessage } from '@/lib/errors';
import { reportSyncError } from '@/store/sync-error-store';

import { duePlan } from './charges';
import { subscribeToSubscriptions, updateSubscription } from './repository';
import type { Subscription } from './types';

export function useSubscriptionCharges(uid: string | null): void {
  const [state, setState] = useState<{ uid: string | null; items: Subscription[] }>({
    uid: null,
    items: [],
  });
  const isSyncing = useRef(false);
  const hasPending = useRef(false);
  const failed = useRef<Set<string>>(new Set());
  const isMounted = useRef(true);
  const [syncTick, setSyncTick] = useState(0);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    failed.current.clear();

    if (!uid) return;

    return subscribeToSubscriptions(uid, (next) => {
      failed.current.clear();
      setState({ uid, items: next });
    });
  }, [uid]);

  useEffect(() => {
    if (!uid) return;

    const timer = setInterval(() => {
      if (isMounted.current) setSyncTick((value) => value + 1);
    }, 60_000);

    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') setSyncTick((value) => value + 1);
    });

    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [uid]);

  useEffect(() => {
    if (!uid || state.uid !== uid) return;
    if (isSyncing.current) {
      hasPending.current = true;
      return;
    }

    const now = new Date();
    const due = state.items
      .filter((subscription) => !failed.current.has(subscription.id))
      .map((subscription) => ({ subscription, plan: duePlan(subscription, now) }))
      .filter((entry) => entry.plan.dates.length > 0);
    if (due.length === 0) return;

    isSyncing.current = true;
    void (async () => {
      for (const { subscription, plan } of due) {
        try {
          // Write deterministic charge expense before advancing nextPaymentAt for idempotent retry; skip price === 0 (rules require amount > 0).
          if (subscription.price > 0) {
            for (const chargedAt of plan.dates) {
              await createSubscriptionCharge(uid, {
                subscriptionId: subscription.id,
                subscriptionName: subscription.name,
                amount: subscription.price,
                chargedAt,
              });
            }
          }

          await updateSubscription(uid, subscription.id, {
            nextPaymentAt: plan.nextPaymentAt,
            endsAt: plan.endsAt,
            ...(plan.clearsTrial ? { isTrial: false } : {}),
          });
        } catch (cause) {
          failed.current.add(subscription.id);
          reportSyncError(
            toUserMessage(
              cause,
              translateNow('subscriptions.chargeFailed', { name: subscription.name }),
            ),
          );
        }
      }
    })().finally(() => {
      isSyncing.current = false;
      if (hasPending.current && isMounted.current) {
        hasPending.current = false;
        setSyncTick((value) => value + 1);
      }
    });
  }, [uid, state, syncTick]);
}
