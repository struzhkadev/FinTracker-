export type SubscriptionCategory = 'entertainment' | 'software' | 'health' | 'other';

export type BillingPeriod = 'month' | 'year';

export type ReminderDays = 1 | 3;

export type SubscriptionStatus = 'active' | 'soon' | 'paused' | 'cancelled' | 'expired';

export type Subscription = {
  id: string;
  serviceKey: string | null;
  name: string;
  category: SubscriptionCategory;
  plan: string;
  price: number;
  period: BillingPeriod;
  nextPaymentAt: Date;
  endsAt: Date;
  anchorDay: number;
  isTrial: boolean;
  isCancelled: boolean;
  isPaused: boolean;
  canPause: boolean;
  reminderDays: ReminderDays;
  color: string;
  badge: string;
  createdAt: Date | null;
};

export type NewSubscription = {
  serviceKey: string | null;
  name: string;
  category: SubscriptionCategory;
  plan: string;
  price: number;
  period: BillingPeriod;
  color: string;
  badge: string;
  daysUntilPayment: number;
  anchorDay: number;
  isTrial: boolean;
  canPause: boolean;
  chargeToday?: boolean;
};
