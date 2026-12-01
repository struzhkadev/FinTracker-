// Mirrors firestore.rules limits (Firestore string.size() counts Unicode code points).
export const LIMITS = {
  moneyAmount: 100_000_000,
  subscriptionPrice: 1_000_000,
  categoryName: 40,
  goalTitle: 60,
  subscriptionName: 60,
  comment: 200,
} as const;
