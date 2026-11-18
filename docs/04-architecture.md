# Architecture

How FinTracker is put together: layers, data flow, state, the subscriptions engine, the notification
pipeline and the conventions the code follows. The goal is that a new developer can add a screen or
a feature without reverse-engineering the project.

- [1. Big picture](#1-big-picture)
- [2. Layers](#2-layers)
- [3. Routing and access control](#3-routing-and-access-control)
- [4. Data flow](#4-data-flow)
- [5. Firestore schema and rules](#5-firestore-schema-and-rules)
- [6. Money arithmetic](#6-money-arithmetic)
- [7. Subscriptions engine](#7-subscriptions-engine)
- [8. Notifications pipeline](#8-notifications-pipeline)
- [9. State management](#9-state-management)
- [10. Error handling](#10-error-handling)
- [11. Localization layer](#11-localization-layer)
- [12. Conventions](#12-conventions)
- [13. Recipes: how to add things](#13-recipes-how-to-add-things)

---

## 1. Big picture

```
┌───────────────────────────────────────────────────────────────┐
│ app/ (expo-router)                                            │
│   routes = screens; they read state and call repositories      │
├───────────────────────────────────────────────────────────────┤
│ features/*/                                                   │
│   logic.ts       pure functions (money, dates, filters)        │
│   repository.ts  Firestore read/write + Timestamp → Date       │
│   components/    UI that belongs to the domain                 │
├───────────────────────────────────────────────────────────────┤
│ lib/            firebase, env, formatting, errors, navigation  │
│ store/          Zustand: session, preferences, connection, ... │
│ theme/          design tokens and fonts                        │
│ i18n/           dictionaries, plurals, date formatting         │
└───────────────────────────────────────────────────────────────┘
```

Rules of thumb:

- A screen never talks to Firestore directly — it goes through `features/*/repository.ts`.
- Anything that can be computed is computed in `logic.ts` as a pure function.
- Anything reused by more than one screen goes to `components/` or `features/*/components/`.

## 2. Layers

### `src/app` — routing shell

Screens only compose: subscribe to data, keep local UI state (filters, open sheets, selected id) and
render domain components. Screens are the only place with default exports — that is what expo-router
expects.

### `src/features/*` — domain

Each feature folder has the same shape:

| File | Responsibility |
| --- | --- |
| `types.ts` | Domain model with `Date` instead of `Timestamp` |
| `repository.ts` | `subscribeTo…`, `create…`, `update…`, `delete…`; converts Firestore data |
| `logic.ts` | Pure functions: summaries, filters, sorting, labels |
| `components/` | Domain UI: cards, sheets, charts |

### `src/lib` — infrastructure

| Module | Responsibility |
| --- | --- |
| `firebase.ts` | Initialises the native Firebase app, auth and Firestore, connects emulators in dev |
| `env.ts` | Reads `EXPO_PUBLIC_*` variables, validates the Google client id |
| `format.ts` | Money, amounts, dates, parsing user input (no `Intl` — Hermes builds vary) |
| `errors.ts` | `toUserMessage` — thrown value → human sentence; `reportLoadFailure` |
| `navigation.ts` | `goBackOrHome` — safe back for screens opened by deep link |
| `limits.ts` | Helpers for monthly spending limits |
| `storage.ts` | MMKV instance used by persisted stores |

### `src/store` — client state

Zustand stores, one concern each: `auth-store` (session status), `preferences-store` (language,
color scheme — persisted in MMKV), `connection-store` (offline flag), `toast-store`,
`sync-error-store` (background write failures).

## 3. Routing and access control

```
src/app/
  _layout.tsx          root: fonts + Firebase auth listener + Stack.Protected guards
  (auth)/              sign-in, sign-up
  verify-email.tsx     shown while the email is not confirmed
  (app)/               authenticated area
  +not-found.tsx       404
```

`src/app/_layout.tsx`:

1. Loads Rubik with `useAppFonts()` **before** the first frame — otherwise the sign-in screen would
   flash with the system font.
2. Subscribes to `onAuthStateChanged` **and** `onIdTokenChanged`, because re-reading the user
   (`reload`, `getIdToken(true)`) only fires the second one.
3. Falls back to `auth.currentUser` after 8 seconds if Firebase never answers — the splash screen must
   not hang forever.
4. Maps the session status to three protected groups:

```tsx
<Stack.Protected guard={status === 'authenticated'}><Stack.Screen name="(app)" /></Stack.Protected>
<Stack.Protected guard={status === 'unverified'}><Stack.Screen name="verify-email" /></Stack.Protected>
<Stack.Protected guard={status === 'anonymous'}><Stack.Screen name="(auth)" /></Stack.Protected>
```

Routes of inaccessible groups simply do not exist, so no manual redirects and no flicker.

`src/app/(app)/_layout.tsx` is the authenticated shell:

- paints the page gradient for the whole area, including behind the navigation bar;
- renders `Slot` (current tab) + `AppTabBar`;
- mounts `OnboardingFlow` as an overlay until onboarding is complete;
- owns `useSubscriptionCharges` (automatic subscription charges) and `useNotificationScheduler`;
- handles notification taps (cold start and warm start, deduplicated by notification id);
- handles the Android back button: from a tab → Home, from Home → exit;
- shows the global toast and the sync-error dialog.

Tabs are switched with `router.replace`, so tabs never pile up in history.

## 4. Data flow

```
Firestore  ──onSnapshot──▶  features/*/repository   ──callback──▶  screen state
                                   ▲                                    │
                                   │                                    ▼
                             create/update/delete  ◀────────────  user action
```

1. A screen calls `subscribeToExpenses(uid, setExpenses)` inside `useEffect` and returns the
   unsubscribe function.
2. The repository maps documents (`Timestamp` → `Date`, defaults for missing fields) and calls the
   callback. Firestore delivers the **local cache first**, then the server snapshot.
3. A user action calls `createExpense(...)` / `updateSubscription(...)` and **does not await the
   server**: `setDoc` resolves only after the server acknowledges, so awaiting it would hang the sheet
   when offline. The local cache updates immediately and the subscription re-renders the screen.
4. Failures are routed to the UI: local ones through a dialog, background ones through
   `reportSyncError`.

Offline behaviour:

- `subscribeToUserProfile` is started with `includeMetadataChanges: true`, so the "from cache" flag
  updates without data changes; `(app)/_layout` writes it into `connection-store`.
- `OfflineBadge` and clock marks in lists tell the user they are looking at a cached copy.

## 5. Firestore schema and rules

```
users/{uid}
  uid                 string    — must equal the document id
  email               string?
  displayName         string?
  photoURL            string?
  currency            string    — 'BYN' by default
  monthlyIncome       number?   — planned income, null = not set
  currentBalance      number?   — opening balance from onboarding
  onboardingCompleted boolean
  notificationsEnabled boolean  — derived: at least one topic enabled
  notificationTopics  map       — { subscriptions, analytics, balance, goals }
  createdAt           timestamp — immutable

  categories/{id}
    name, icon, isCustom, presetKey, kind ('expense' | 'income'), limit

  goals/{id}
    title, targetAmount, savedAmount, deadline ('YYYY-MM-DD'), currency

  subscriptions/{id}
    name, serviceKey, category, plan, planKey, price, period ('month' | 'year'),
    nextPaymentAt, endsAt, anchorDay, isTrial, isCancelled, isPaused,
    canPause, note ('work' | 'personal'), reminderDays (1 | 3), color, badge, createdAt

  expenses/{id}
    amount, categoryId, categoryName, categoryIcon, comment, spentAt,
    source ('manual' | 'subscription'), subscriptionId

  incomes/{id}
    amount, categoryKey, categoryName, categoryIcon, comment, receivedAt
```

Important details encoded in the model:

- **`anchorDay`** keeps the billing day (1–31). A subscription anchored to the 31st would otherwise
  collapse to the 28th after February and never recover.
- **`planKey`** stores the translation key of the plan; the document keeps canonical text in `plan`,
  so the same data renders in any language.
- **`categoryName` / `categoryIcon` are copied into records** at write time. Renaming or deleting a
  category therefore never rewrites history.
- **Subscription charges have deterministic ids** (`chargeDocumentId(subscriptionId, chargedAt)`), so
  a repeated charge cannot create a duplicate.

Rules ([firestore.rules](../firestore.rules)) enforce: owner-only access, immutable `uid` and
`createdAt`, no client-side profile deletion, and field validation (types, ranges, enumerations) so
garbage never reaches the database.

## 6. Money arithmetic

One source of truth, three screens:

| Function | Module | Purpose |
| --- | --- | --- |
| `buildMonthSummary` | `features/money/logic.ts` | income, spent, subscriptions charged/planned, outcome, left, planDiff |
| `liveBalance` | `features/balance/logic.ts` | opening balance + all incomes − all expenses |
| `summarize` | `features/subscriptions/logic.ts` | active count and monthly total of subscriptions |

Formulae:

```
liveBalance   = currentBalance + Σ incomes − Σ expenses
monthSummary  = { income: Σ incomes(month), spent: Σ expenses(month), left: income − spent }
freeNow       = liveBalance − goalsSaved − upcomingThisMonth
```

The same rules everywhere: **subscription charges live in the expense journal** (they are ordinary
records with `source: 'subscription'`), so they are included in `spent` once and never double-counted.

All money is rounded to cents (`toCents`) at the moment of writing, because `0.3 − (0.1 + 0.2)` in
floating point is `−5.5e−17`.

## 7. Subscriptions engine

`useSubscriptionCharges(uid)` (mounted in `(app)/_layout`) makes subscriptions behave like a bank
card: when `nextPaymentAt` arrives, money leaves and the schedule moves forward.

```
duePlan(subscription, now)          → list of periods that are due
createSubscriptionCharge(...)       → expense record with a deterministic id
updateSubscription(nextPaymentAt…, endsAt…) → shift the period
```

Order matters: **first the record, then the date shift.** If the process dies between the two, the
next run sees the same date, notices the record already exists and only shifts the period.

Pausing and resuming: on pause nothing is charged; on resume `datesAfterResume` moves the dates
forward, otherwise the scheduler would immediately "catch up" and emit one charge per missed period.

## 8. Notifications pipeline

```
useNotificationScheduler(uid, enabled, topics, startingBalance, currency)
        │
        ├─ subscribes to expenses, incomes, subscriptions, categories, goals
        │
        ▼  (debounced 2s after the last change)
planNotifications({ ...data, now, language })   → PlannedNotification[]
        │        marker, title, body, target, when, priority
        ▼
filterByTopics(planned, topics)                 → drop disabled sections
        │
        ▼
syncNotifications(planned)                      → expo-notifications schedule
```

- `plan.ts` is pure and holds every reminder type (charges, trial ending, limit exhausted, goal
  reached, deadline, negative free money, weekly digest, balance check, "log your spending"). Each
  item has a `priority`; `selectByDailyLimit` keeps at most one notification per day.
- `normalize`/`filterByTopics` map every notification to a `target` (`/subscriptions`, `/analytics`,
  `/balance`, `/goals`), and the profile switches (`notificationTopics`) decide which sections the
  user actually receives.
- `service.ts` wraps the native calls: permission, scheduling, cancellation. It never runs on import,
  so the app boots without touching native notifications.
- `notifications.tsx` renders the same plan (filtered by topics) so the user can see what is coming.

## 9. State management

| Store | State | Notes |
| --- | --- | --- |
| `auth-store` | `status`, `user` | Driven by Firebase auth listeners; `status` selects the route group |
| `preferences-store` | `language`, `colorScheme` | Persisted in MMKV via Zustand `persist` |
| `connection-store` | `offline` | Set from the profile snapshot metadata |
| `toast-store` | `message`, `show`, `dismiss` | Short confirmations ("Recorded · 12,00") |
| `sync-error-store` | `title`, `message` | Background write failures shown as one global dialog |

Server data is **not** copied into stores: it lives in screen state, fed by subscriptions. Stores
hold only cross-cutting state.

## 10. Error handling

```
throw ──▶ toUserMessage(cause, fallback) ──▶ human sentence in the current language
                 │
      ┌──────────┴───────────┐
      ▼                      ▼
 local dialog         sync-error-store (global dialog)
```

- Screens catch around user actions and show `MessageDialog` with a title like
  "Could not save the subscription".
- Errors that arrive after a sheet has closed (a write rejected by the server later) are reported to
  `sync-error-store` and shown once, globally.
- Repository subscriptions pass an error handler to `onSnapshot`, otherwise a failed read leaves the
  screen on a spinner forever.
- `assertGoogleWebClientId` turns a missing env variable into an explanatory message instead of a
  cryptic native error.

## 11. Localization layer

`src/i18n` provides:

- `translate(language, key, params)` — substitution of `{name}` placeholders.
- `useTranslation()` — `{ t, plural, language, setLanguage }`, re-renders on language change.
- `translateNow(key)` — for code outside React (repositories, stores).
- `presetLabel(presetKey, fallback, t)` — translates preset keys only; user text is shown as is.
- `formatPlural(key, count, language)` — `5 дней` / `5 days` without `Intl`.
- `dates.ts` — month names, full dates, day-and-month formatting.

`ru.ts` is the source of the key union (`TranslationKey`); `en.ts` is typed as
`Record<TranslationKey, string>`, so missing keys are compile errors.

## 12. Conventions

- **Language of the code.** Identifiers are English; comments and UI copy are Russian. Comments
  explain *why* a decision was made (often what went wrong before), not *what* the line does.
- **No `Intl`.** Date and money formatting is hand-written: Hermes builds in this project may lack
  full ICU data.
- **No manual refetch.** If data can change elsewhere, it comes from a subscription.
- **Optimistic writes.** Do not `await` Firestore writes on the UI path; report failures instead.
- **Pure logic in `logic.ts`.** If a function touches React or Firestore, it does not belong there.
- **Sheets over screens** for short forms (filters, deposits, money settings) — fewer navigation
  steps, no history pollution.
- **Route typing.** `experiments.typedRoutes` is on, so `router.push('/subscriptions')` is checked by
  the compiler; a renamed file breaks the build instead of failing at runtime.

## 13. Recipes: how to add things

### A new screen

1. Create the file in `src/app/(app)/`, e.g. `budget.tsx`. The route becomes `/budget`.
2. Copy the screen skeleton: `SafeAreaView edges={['top']}` → header (`BackButton` + title) →
   `ScrollView` with `contentContainerStyle={styles.content}` (`paddingHorizontal: 18`, `gap: 12`).
3. Subscribe to data in `useEffect`, keep only UI state locally.
4. If the screen belongs to a tab, add it to the `owns` array of that tab in
   [src/components/tab-bar.tsx](../src/components/tab-bar.tsx) so the correct tab stays highlighted.
5. Add translation keys to **both** dictionaries.

### A new feature folder

```
src/features/budget/
  types.ts        model with Date fields
  repository.ts   subscribeToBudgets / createBudget / updateBudget / deleteBudget
  logic.ts        pure calculations
  components/     cards and sheets
```

Repository shape to copy from `features/expenses/repository.ts`:

```ts
export function subscribeToBudgets(uid: string, listener: (items: Budget[]) => void, onError?: (e: unknown) => void) {
  return onSnapshot(query(collection(db, USERS_COLLECTION, uid, 'budgets'), orderBy('createdAt', 'desc')), (snapshot) => {
    listener(snapshot.docs.map((doc) => toBudget(doc.id, doc.data())));
  }, (error) => onError?.(error));
}
```

Then extend `firestore.rules` with a `match /budgets/{budgetId}` block that validates the fields.

### A new reminder

1. Add a branch to `planNotifications` in `features/notifications/plan.ts` with a stable `marker`,
   `target`, `priority` and `when`.
2. If it belongs to a new section, extend `NotificationTopic` in `features/notifications/topics.ts`
   and the switch list in `features/profile/components/*`.
3. Add the strings; the body text is generated at plan time, in the user's language.

### A new icon

- Monochrome UI icon → `@expo/vector-icons` (`Feather`, `MaterialCommunityIcons`).
- Complex vector shape, chart or ring → `react-native-svg` component.
- Icon delivered as an SVG file → put the source into `assets/Icons/`, rasterise to PNG at 6–8× and
  render it through `Image` with `tintColor` (React Native cannot render SVG through `Image`).
