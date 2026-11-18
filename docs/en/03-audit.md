# FinTracker audit: bugs, risks and business logic

Date: 19 October 2026. Reviewed by reading all of `src/`, `firestore.rules`, `firebase.json`,
`.firebaserc`, `package.json`, `.env.example` and the Android emulator logs. Numeric scenarios
(subscription date drift, float arithmetic) were additionally verified by execution. No code was
changed.

Priorities:

- **P0** — breaks money or data in an ordinary scenario.
- **P1** — the user sees wrong numbers, a dead feature, or cannot perform an action.
- **P2** — not visible now, but will surface as data grows, the schema changes, or in another
  environment.

Notation: `file:line` — reference to the code; **[runtime]** — a conclusion from reading the code that
needs confirmation on a device; **[verify]** — there is indirect evidence and a focused test is
needed.

---

## Device verification results (19.10.2026)

Verified on an Android emulator (API 34), account `d13JO2…`, real Firebase project.

| # | Item | Verdict |
|---|---|---|
| 1 | Double `router.back()` | **Bug exists, but not P0.** Saving succeeds, navigation back to the screen works, and the dev build logs a `GO_BACK` warning (17:20:32). In production it is a silent no-op. Downgraded to P2. |
| 2 | Save error never reaches the user | **Confirmed.** An expense of 1 000 000 000: the form closed, no record, no dialog. |
| 3 | Rule rejections are invisible | **Confirmed.** `Write failed at users/…/expenses/0xpaNZuwm16iP6XjrVPf: PERMISSION_DENIED` — nothing in the UI. |
| 4 | UI limits ≠ rules | **Confirmed.** 1e9 passed form validation, was rejected by the rule, and silently lost. |
| 5 | `size()` counts bytes | **Not a bug. The item was wrong.** The category "Коммунальные платежи и связь" (28 characters, 56 bytes) was saved under a limit of 40 → `size()` counts characters. See the corrected section 5. |
| 6 | Onboarding can be blocked | **Not verified on a device** (needs a new account). The batching mechanics are correct, but because of item 5 the risk narrowed: only a name longer than 40 **characters** breaks it, and the onboarding field has no `maxLength`. |
| 7 | Subscription with price 0 | **Confirmed.** The subscription was created ("Active: 5"), the charge `expenses/sub_Y1Xul…2026-10-19` was rejected. An error is shown (unlike the expense form), but the state is inconsistent: the subscription exists, the payment does not. |
| 8 | Pause → catch-up charges | **Partially confirmed.** Pause and resume **do not** shift dates (after pause and after resume — "18 November 2026"), so missed periods will be charged on resume. The records themselves cannot be reproduced live: a past date is required. |
| 9 | Double counting in "Dynamics" | **Confirmed.** "Most in the period: 187,96" versus "Expenses" 164,97; the difference 22,99 equals the planned cost of subscriptions. |
| 10 | Billing day drift | **Not verified on a device:** requires a subscription billing on the 31st and a transition through a short month. The evidence is the code and a Node run of `addMonths` (31 → 28 → 28 → 28). |

Additionally found on the device:

- Navigating by deep link to `/add-expense` and saving leaves the form open: `router.back()` has
  nothing to unwind, and pressing "Save" again creates a duplicate.
- The bottom tab bar is visible on pushed form screens (both the expense form and "Goals").
- In the dev build the LogBox toast covers taps in the lower part of the screen — it blocks "Save" and
  the tabs.
- The user is shown raw Firebase text: `[firestore/permission-denied] The caller does not have
  permission to execute the specified operation.`

Test data was removed after verification (a ZeroSub subscription, a category, an expense of 1,00).

---

## P0 — breaks data and money

### 1. Double `router.back()` after saving an expense or income

> **Verified on a device: the bug exists, but severity is P2, not P0.** Saving succeeds, returning to
> the right screen works, and the extra call only writes `GO_BACK` to the log in a dev build (a silent
> no-op in production). No data is lost. See the table above.

`src/components/money-entry-form.tsx:176` calls `router.back()` right after `void onSubmit(...)`, and
the screen does the same after `await`: `add-expense.tsx:47`, `add-income.tsx:73`,
`edit-expense.tsx:72`, `edit-income.tsx:80`.

Scenario: Home → "+ Expense" → amount → category → "Save". The form closes, the second call goes one
step back: either to the screen we came from (Balance → Home), or, if there is no history, the console
receives `The action 'GO_BACK' was not handled by any navigator` — exactly the error that was hanging
on the emulator at 16:51:29.

Fix: keep the return in one place; the screen decides when to close.

### 2. Save errors never reach the user

`money-entry-form.tsx:170-176`: the catch calls `setSaveError(...)`, but the component is already
unmounted (item 1), and the `MessageDialog` lives inside the form (`:378-383`), so it can never be
shown. Also `:155/:175` — `setIsSaving(true)` and `false` happen in one synchronous handler, so
"Saving…" never appears and nothing protects against a double tap.

Scenario: an amount above `100000000` (`firestore.rules:119-121`) → the button stays enabled → the
write is rejected → the form closes, there is no error and no expense.

### 3. Any Firestore rule rejection is invisible

No `onSnapshot` receives `onError`: `user-document.ts:89-107`, `finance/collections.ts:120-139` (the
parameter does not exist at all), while the repositories have it but callers never pass it
(`index.tsx:100-117`, `balance.tsx:74-93`, `analytics.tsx:68-86`, `subscriptions.tsx:99-120`).

A write rejected by the rules can be seen neither in `.catch` (the form is already closed and
unmounted) nor through a subscription. The fate of the `setDoc` promise offline differs: according to
the code comments it does not settle until the server answers (`money-entry-form.tsx:158-162`,
`subscriptions.tsx:438-441`), while during the audit it was observed settling locally with the
rejection arriving later as a rollback. Either way the result is the same: **data disappears
silently**. **[runtime]**

Fix: `onError` in every listener plus a single "changes were not saved" banner; client-side
pre-validation using the same schema as the rules; rule tests for the rejected cases.

### 4. UI value limits do not match the rules

Rules: expense/income amount > 0 and ≤ 100 000 000 (`rules:119-121`, `:134-137`), subscription price
≤ 1 000 000 (`:49`), subscription name ≤ 60 (`:47`).

UI: `maxLength` exists in only three fields (`category-sheet.tsx:126`, `money-entry-form.tsx:281`,
`goal-sheet.tsx:168`). The subscription name (`add-subscription-sheet.tsx:293-301`) and price
(`:333-365`) are unbounded, and so is the amount in the expense form (`money-entry-form.tsx:197-205`).

### 5. Length limits: both the client and the rules count characters — but `maxLength` is not everywhere

> **Verified on a device: there is no byte semantics.** The category "Коммунальные платежи и связь"
> (28 characters, 56 UTF-8 bytes) was saved under a limit of 40 → `size()` counts characters. The
> original bytes hypothesis (and the reference to the emoji story) was not confirmed: that case had a
> different cause. The item is downgraded to P2.

`firestore.rules:23-25` uses `value.size()`; the limits are: category ≤ 40 (`:83`), goal ≤ 60 (`:93`),
`categoryName` ≤ 40 (`:121`, `:136`), subscription name ≤ 60 (`:47`), icon ≤ 8 (`:85`). `maxLength`
is set in the UI for only three fields (`category-sheet.tsx:126`, `money-entry-form.tsx:281`,
`goal-sheet.tsx:168`), while the subscription name and the onboarding steps have none
(`add-subscription-sheet.tsx:293-301`, `step-categories.tsx:106-123`, `step-goal.tsx`).

The remaining problem: input longer than 40/60 **characters** is rejected by the rules after the form
has closed (see items 2–4) and in onboarding it fails the whole batch (item 6). It is a narrow
scenario, but one `maxLength` fixes it.

### 6. Onboarding can be blocked by a single long line

> **Not verified on a device** (needs a new account). The mechanics are confirmed by the code; after
> the item 5 check it only triggers on a name longer than 40 characters.

A custom category is entered without `maxLength` (`step-categories.tsx:106-123`), and so is the goal
title (`step-goal.tsx`). Everything is written as one batch (`finance/collections.ts:51-90`): a
rejection on one document cancels the whole batch. "Skip" clears only income, balance and goal
(`onboarding-flow.tsx:47-59`), the categories stay → "Done" fails again, the overlay never closes, and
the bottom bar stays hidden (`(app)/_layout.tsx:46`).

Offline it is worse: the batch is applied locally, `onboardingCompleted: true` arrives from the cache
→ the overlay closes → the server rejects → local records roll back → onboarding reopens with the data
lost. **[runtime]**

### 7. A subscription with price 0 gets stuck in synchronization

`add-subscription-sheet.tsx:131` allows a price of 0, the rules allow `price >= 0` (`rules:48`), but an
expense write requires `amount > 0` (`rules:119`). In the scheduler
(`use-subscription-charges.ts:42-57`) the charge is written first and the date shifted second. A zero
charge is rejected → exception → `updateSubscription` does not run → `nextPaymentAt` stays in the past
→ the attempt repeats on the next snapshot. The error is swallowed by `.catch(() => {})` (`:59-62`).

Result: there is never an expense, the subscription is permanently "overdue", and the attempts never
stop. With the reverse application order (if the promise settles locally) the date moves forward
without an expense — the period is "paid" with money that never existed.

Also `createSubscription` is not atomic (`subscriptions/repository.ts:149-182`): the subscription is
created, the charge is rejected → the user sees an error and creates the subscription again →
duplicates.

### 8. Pausing a subscription accumulates "debt": resuming charges everything missed

`subscriptions.tsx:361` toggles only `isPaused`; the scheduler shifts nothing during the pause
(`charges.ts:40-42`). After resuming, `duePlan` sees all past periods and writes one expense per period
(up to 60 per run, `charges.ts:18`).

Scenario: 9,99/month, paused 1 February – 30 April, resumed 1 May → three retroactive records of 9,99,
and the balance and reports for February–April are rewritten.

### 9. Double counting of subscriptions in "Spending dynamics"

Charges are written into the journal as ordinary expenses (`expenses/repository.ts:171-186`,
`categoryId: 'subscriptions'`), but `monthlySeries` also adds the planned cost
(`analytics/logic.ts:232-235`):

```js
sumExpenses(expensesOfMonth(expenses, monthStart)) +
  subscriptionMonthlyTotal(activeInMonth(subscriptions, monthStart))
```

Verified: Spotify 19,99 charged on 5 October → "Expenses" = 19,99, the October bar = 39,98. A yearly
240 charged in January: January 260, February–June 20 each (phantom), total 360 versus the real 240.
The "Most in the period" caption is also inflated (`analytics.tsx:269,392`).

Cause: two formulas live side by side — the correct one (`money/logic.ts:53-81`, charges are already
inside `spent`) and an outdated one. The comment at `analytics.tsx:123-124` claims the opposite of
what the code does.

### 10. The billing day irreversibly drifts after a short month

`charges.ts:51` computes the next date from the **already clipped** one:
`addMonths(nextPaymentAt, 1)`. Verified by execution: `31 Jan → 28 Feb → 28 Mar → 28 Apr → 28 May`.
Returning to the 31st was expected. The correct approach is described right there —
`paymentDayInMonth` in `analytics/logic.ts:337-348` keeps the day of the anchor date, but it is not
applied to real charges.

Result: a subscription that bills "on the 31st" becomes "on the 28th" forever, the analytics calendar
and the scheduler show different dates, and the progress bar and `endsAt` drift as well.

---

## P1 — visible to the user

### 11. The profile can become permanently non-editable **[verify]**

`ensureUserDocument` (`user-document.ts:66-82`) does `getDoc` + `setDoc` without merge, and its error
is swallowed (`index.tsx:93-95`). If the first sign-in happened offline, the onboarding batch creates
`users/{uid}` **without `createdAt`** (`collections.ts:54-67`), while the update rule requires
`request.resource.data.createdAt == resource.data.createdAt` (`rules:72-74`). Accessing a missing field
in rules is an evaluation error, i.e. a permanent denial: "Balance and income", currency and onboarding
are never saved again.

Fix: write `createdAt` in the batch, make `ensureUserDocument` a transaction with merge, and make the
rule tolerant of a missing field.

### 12. Legacy subscriptions can neither be seen nor modified

`subscribeToSubscriptions` sorts by `orderBy('nextPaymentAt')` (`subscriptions/repository.ts:129`) —
documents without that field never appear in the result. And `update` validates the whole merged
document (`rules:104-109` + `:43-61`), so a subscription of the old schema
(`title/amount/nextPaymentDate`, acknowledged at `rules:100-103`) cannot be cancelled, paused or
shifted — only deleted. It also breaks the charge pass (item 7).

Fix: a one-off migration + `schemaVersion`, and validate `diff().affectedKeys()` instead of the whole
document.

### 13. The subscription currency is hard-coded to BYN

`subscriptions.tsx:58` (`const CURRENCY = 'BYN'`, used at `:151`, `:261`, `:279`, `:344`) and the
catalog at `add-subscription-sheet.tsx:269`. Other screens take the currency from the profile
(`balance.tsx:84`, `analytics.tsx:78`, `goals.tsx:52`, `index.tsx:122`).

Scenario: USD chosen during onboarding → "Subscriptions" show `19,99 BYN`, "Balance" shows
`19,99 USD`. The currency cannot be changed later: `profile.tsx:15` — "coming soon", and
`updateCurrency` (`collections.ts:142`) is never called from anywhere.

### 14. The charge reminder is a dead setting

`details-sheet.tsx:249-254` writes `reminderDays`, but nothing ever reads it, and
`expo-notifications` is missing from the dependencies. The text at `:257-261` promises that the app
will "stop reminding about the payment". Notification channels in the profile are local `useState`
(`profile.tsx:121-150`), reset on restart, and affect nothing.

### 15. The end-of-month forecast is wrong in two places

`analytics/logic.ts:257-278` filters by `isBillable`, which excludes trial subscriptions
(`subscriptions/logic.ts:70-72`) — the end of a trial, after which 19,99 will be charged, never reaches
"upcoming" or the forecast. Also `dailyRate = spent / daysPassed` (`:309-312`): on the 1st, a single
purchase of 1000 produces a forecast of `1000 + 1000×30 = 31 000`.

### 16. A phantom "overspend of 0,00" caused by floats

`money/logic.ts:78-79`: `left = income - spent`. Income 0,30; expenses 0,10 and 0,20 →
`spent = 0.30000000000000004`, `left = -5.55e-17` (verified by execution). Then `left < 0` is true →
`index.tsx:237-244` renders "This month is overspent by 0,00 BYN", and `analytics.tsx:352-356` renders
red text. Cents (`Math.round(x*100)`) or a threshold of `left < -0.005` is needed.

### 17. Overdue subscriptions are excluded from "Free"

`index.tsx:172`: `item.nextPaymentAt > now`. If the date is in the past (the app was not opened, or the
subscription was paused), the payment lands neither in charges nor in "will still be charged", so the
free amount is overstated.

### 18. Editing a record is impossible in three typical cases

`money-entry-form.tsx:137-141` looks up the category by `id`, and "Save" is enabled only when a
category is found:

- the category was deleted (`categories.tsx:129-132`) — the old expense cannot be fixed;
- a "custom source" of income is saved with the key `''` (`money-entry-form.tsx:82`,
  `add-income.tsx:46-56`) — it matches nothing when editing;
- an income has the old key `salary` while custom sources already exist (`incomes/types.ts:44-52`,
  `add-income.tsx:45-57`) — same thing;
- a subscription charge has `categoryId: 'subscriptions'` (`expenses/repository.ts:140`), such a
  category is not in the list → editing from the feed (`balance.tsx:252-258`) always hits a disabled
  button.

The reason is never stated: `error` is declared (`:126`), cleared (`:156`) and rendered (`:343`) in the
form, but never assigned.

### 19. Edit screens without an `id` — a spinner forever

`edit-expense.tsx:38-56`, `edit-income.tsx:38-56`: `if (!uid || !id) return;` while `isLoading = true`.
The route is reachable by deep link (`scheme: fintracker`). The "Record not found" state
(`edit-expense.tsx:85-91`) also has no "Back" button, and the stack header is hidden
(`app/_layout.tsx:47`).

### 20. Home can hang forever, without the tab bar

`user-document.ts:89-107` has no `onError`: on a read error `hasLoadedProfile` stays `false`
(`index.tsx:300-306`), and the tab bar waits for `isOnboardingDone` (`(app)/_layout.tsx:27,46`).
No error, no exit, no navigation.

### 21. Screens claim "no data" instead of showing an error

`onError` is not passed to `subscribeToExpenses/Incomes/Categories/Goals` at `balance.tsx:77-88`,
`analytics.tsx:68-86`, `index.tsx:100-117`, `goals.tsx:47-58`, `categories.tsx:56-59`. On
`permission-denied` the user sees "No operations yet". The correct example is
`subscriptions.tsx:96-114`.

### 22. The email verification screen

`verify-email.tsx:72-84`: a 5-second interval with a network `reload()`, the dependency `[user, ...]`
restarts it on every token refresh, and there is no in-flight guard → requests overlap; 10 minutes in
the inbox ≈ 120 requests. `:28` — a 60-second cooldown starts immediately, even though this screen sent
no email. `:173-180` — `void signOut()` without `catch`.

### 23. Dark theme is only half applied

`theme/index.ts:59-64` supports light and dark, but the palette of most screens is hard-wired to light
(`theme/palette.ts:8-43`): balance, analytics, subscriptions, profile, goals, categories, the bottom
bar. `useTheme()` is used only by Home, sign-in, onboarding and the primitives.

### 24. The keyboard covers fields in sheets

`goal-sheet.tsx:94`, `category-sheet.tsx:101`, `money-sheet.tsx:63-64`,
`add-subscription-sheet.tsx:172-211` — not a single `KeyboardAvoidingView`, although the screen forms
have one (`money-entry-form.tsx:181-183`). On Android the field and the button slide under the keyboard.

### 25. Two modals at once

`categories.tsx:232-257`, `goals.tsx:201-226`: `ConfirmDialog` is a sibling of an open sheet. On iOS
the second presentation may fail to open or may close the first one. The reference implementation is
`details-sheet.tsx:301-319` (the dialog inside the modal).

### 26. The hardware back button is not handled

`BackHandler` is not used anywhere. Tabs are switched with `replace` (`tab-bar.tsx:102`), so system
back from "Analytics" or "Profile" exits the app instead of returning to Home.

### 27. `router.back()` without a history check

`goals.tsx:135`, `categories.tsx:138`, `money-entry-form.tsx:185`, `sign-up.tsx:76,153`. The correct
example already exists — `subscriptions.tsx:205-209`.

### 28. The Firestore cache is not cleared on sign-out

`google-sign-in.ts:66-73` only calls `signOut()`. The previous user's financial data stays on the
device — on a shared phone it can be seen offline.

### 29. Sign-out errors are swallowed

`profile.tsx:156-164`: `try { await signOut() } finally { ... }` without `catch`, called through `void`.

### 30. The "this email is already used by another sign-in method" error is not translated

`auth/errors.ts:7-24` does not know `account-exists-with-different-credential` — and that is the most
frequent case: the current user has a password account on a gmail address, "Sign in with Google" then
shows raw English text. Also `google-sign-in.ts:52-58` throws a three-line developer instruction (about
SHA-1 and the Web Client ID) into the UI.

### 31. `parsePrice` silently corrupts amounts

`add-subscription-sheet.tsx:120`: `Number.parseFloat(value.replace(',', '.'))`. For `"1.234,56"` it
produces `"1.234.56"` → **1.234**, without an error. For `"12,34,56"` → 12.34. The price is stored
incorrectly.

### 32. `parseMoney` confuses digit groups and accepts oddities

`lib/format.ts:34-41`: `parseMoney("1,234")` → 1.234 (the user may have meant 1234) — a 1000× error;
`"1.234,56"` → `null` (the button is simply disabled); `"0x10"` → 16, `"1e5"` → 100 000. Strict
parsing is needed: one decimal separator and at most 2 decimals.

### 33. Duplicate income sources in reports

The built-in list uses keys `salary/gift/…` (`incomes/types.ts:44-52`), custom sources use document ids
(`add-income.tsx:49`), and `incomeBreakdown` groups by `categoryKey` (`analytics/logic.ts:136`).
"Salary" from the list and "Salary" created in categories become two rows with the same label. Same for
"Other".

### 34. The "move the billing date" feature is unreachable

`subscriptions.tsx:284` passes `onChangeDate={promptChangeDate}`, while the card accepts the prop and
never calls it (`subscription-card.tsx:37,82`). The dialog and `shiftDate` (`:186-197, 396-412`) are dead
code.

### 35. The subscription deletion text does not match the behaviour

`details-sheet.tsx:306`: "will disappear from the list together with its history". Only the subscription
document is deleted (`subscriptions/repository.ts:203-205`); the charges remain.

### 36. A false "No categories" on a still-loading form

`add-expense.tsx:21-31` has no loading flag, plus `money-entry-form.tsx:211,257-272`: the first frames
show "No categories… Open categories", although the data will arrive through the subscription.

### 37. Percentages and small captions

- `compareMonths` (`analytics/logic.ts:410-422`): `previous = 0,01` → "+1 999 900%".
- `daysUntil("")` → 0 (`finance/model.ts:115-121`), i.e. "due today".
- `remainingShare` divides by a fixed 30/365 (`subscriptions/logic.ts:117-129`): in February the progress
  is immediately 93%, in a 31-day month it is 100% on the billing day.
- `formatAmount(NaN)` → "NaN,undefined" (`lib/format.ts:7-11`); Firestore allows NaN/Infinity, and
  `users/{uid}` is not validated for numbers.

---

## P2 — will surface later

38. **Whole-collection reads** (`expenses/repository.ts:79-95`, `incomes/repository.ts:68-84`,
    `collections.ts:120-139`) without `limit` or a date range, plus `includeMetadataChanges` everywhere →
    double snapshots. 10–20 expenses a day = 3,6–7,3 thousand documents a year; a new device downloads
    the whole history, the 100 MB cache starts evicting, and the free tier (50 000 reads a day) is
    exhausted after ~20 screen openings.
39. **No schema version and no migrations** in any document — every rules change repeats the problem of
    item 12.
40. **`users/{uid}` is barely validated** (`rules:63-77`): one can write `monthlyIncome: "abc"`,
    `currency: {}`, a megabyte-long string, a `createdAt` of any type. Same for the size of
    `comment`/`plan`/`badge` and for extra fields in the other collections.
41. **No cascade deletion and no account deletion**: `allow delete: if false` (`rules:77`), no Cloud
    Functions. Deleting a subscription breaks "Total paid", deleting a category leaves dangling
    `categoryId`s.
42. **No App Check**: the API key is public, rules are the only protection, and nothing stops automated
    quota abuse.
43. **Firestore indexes are not described** (`firebase.json:2-4`, no `firestore.indexes.json`): the first
    `where` + `orderBy` will require an index, and deploying rules does not create it.
44. **The rules do not check `source`/`subscriptionId`** (`rules:116-124`): a manual expense can be
    written as `source: 'subscription'` and distort "Total paid".
45. **`setDoc(..., {merge:true})` instead of `updateDoc`** (`collections.ts:142-144,173-179,207-213`,
    `user-document.ts:122-126`): an edit on one device "resurrects" a deleted category/goal with default
    fields.
46. **`depositToGoal` writes an absolute value** (`collections.ts:228-230`, `goals.tsx:104-113`): two
    devices lose a deposit, and a withdrawal race produces `savedAmount < 0` → a silent rule rejection.
47. **Historical analytics depend on the current subscription state**: `activeInMonth` and `isBillable`
    (`subscriptions/logic.ts:70-104`) are applied to past months — cancelling today reduces last month's
    expenses on the chart.
48. **Denormalization without a stable key**: `categoryId || categoryName` (`analytics/logic.ts:181,445`)
    — a deleted and re-created category with the same name produce two slices; records with an empty
    `categoryId` lose their limit.
49. **Dates without bounds** (`rules:55,122,137`): the year 2500 breaks reports; broken dates get
    `fallback = new Date()` (`subscriptions/repository.ts:75-79`) → a phantom charge.
50. **`chargeDocumentId` uses the local date** (`expenses/repository.ts:158-162`): a timezone change can
    produce a second id for the same period.
51. **`isSyncing` can drop a due subscription** (`use-subscription-charges.ts:31-40,63-65`): a snapshot
    that arrives during a pass is discarded; signing out during a pass keeps writing to the old `uid`.
52. **No rule tests and no staging** (`package.json`, `.firebaserc` — a single project
    `fintracker-3e420`): validation regressions and experiments run on production.
53. **Dead code**: `subscriptions/demo-data.ts`, `updateCurrency` (`collections.ts:142`),
    `paymentsForMonth` (`analytics/logic.ts:357-392`), `FIRESTORE_OFFLINE_ENABLED` (`firebase.ts:36`),
    and `note` (Work/Personal) is never used in reports.
54. **Small things**: CSV without a BOM → mojibake in Excel (`analytics/logic.ts:489-523`);
    `localeCompare` in some places and `<` in others (`collections.ts:127`, `logic.ts:195`);
    `key={index}` (`payments-calendar.tsx:61`, `month-bars.tsx:32`); avatar without `onError`
    (`index.tsx:325-332`); `DEFAULT_GOAL_DEADLINE` is computed at module import while "today" in the step
    is computed when it opens (`onboarding/types.ts:38` + `step-goal.tsx:27`); the duplicate deny block
    `match /{document=**}` (`rules:143-151`) is redundant; `README.md:6-8` describes the project as a
    skeleton without subscriptions and analytics.

---

## What was checked and is fine

- The ownership model is correct: every `allow` goes through `isOwner` (`rules:19-21`), one cannot step
  outside one's branch, someone else's profile cannot be read, and `uid` in the path is compared with the
  document.
- No secrets in the bundle: `.env` holds only the Web Client ID and emulator addresses; `.env` and
  `google-services.json` are not in git (`git check-ignore`); the emulator is enabled only under `__DEV__`
  (`firebase.ts:26`).
- There is no double charge when creating a subscription: the first charge is written only when
  `days >= 28/360`, and `nextPaymentAt` is already one period ahead.
- Division by zero in reports is guarded (`share`, `dailyRate`, `changePercent`, `remainingShare`); there
  are no subscription leaks in effects — all of them return `unsubscribe`.
- A negative category limit is normalized to `null` (`category-sheet.tsx:96`), so "−100% of the limit"
  cannot happen.
- `reloadUser()` is correct: RN Firebase replaces `auth.currentUser`, so the manual `setSession` on the
  verification screen is required and implemented properly.
- Error handling for operation deletion (`balance.tsx:179-204`), `MoneySheet` (`money-sheet.tsx:46-61`)
  and CSV export (`analytics.tsx:205-216`) is correct.

---

## What still needs a device check **[runtime]**

Some items are already closed on the device (see the table at the top): 1, 2, 3, 4, 5, 7, 8, 9.

1. Airplane mode: saving an expense offline — the form, the record, the behaviour after the network
   returns.
2. Onboarding with a new account (item 6): a 45-character category.
3. Billing day drift (item 10): a subscription billing on the 31st across February.
4. Dark system theme: which screens stay light.
5. Signing out and in with another account: are the previous user's offline operations visible.

Limitations: iOS was not launched; airplane mode was not tested; catch-up charges on pause cannot be
reproduced without overriding the system clock.

---

## Fix order

**Iteration 1 — stop losing data (half a day):**

1. `money-entry-form`: remove the return and the `isSaving` reset from the end of the handler, await
   `onSubmit`, show the error on a mounted screen, add a `useRef` lock against double taps.
2. Remove the duplicate `router.back()` from the four screens (item 1 is cosmetic, but the change is
   free).
3. Local validation against the rule bounds: amount ≤ 100 million, price ≤ 1 million, string lengths
   ≤ 40/60 characters.
4. `maxLength` on the onboarding steps and the subscription form.
5. `onError` in every `onSnapshot` plus a sync error banner; human text instead of
   `[firestore/permission-denied]`.

**Iteration 2 — fix the numbers (a day):**

6. Remove double counting in `monthlySeries`.
7. Subscription currency from the profile.
8. Pause and resume: shift dates; anchor billing day.
9. Price 0: do not write a charge (and do not consider the period paid).
10. Close `createdAt` in the onboarding batch, make the rule tolerant.
11. Edit screen: substitute the historical category, handle a missing `id`, show a meaningful error.

**Iteration 3 — infrastructure:**

12. Month-scoped queries + pagination, aggregates for reports.
13. Rules: `hasOnly`, types, field limits, `diff()` for updates; rule tests and staging.
14. Migration of legacy documents + `schemaVersion`.
15. Account deletion and cascade (Cloud Function), App Check, indexes.
16. Decide the fate of dead features: reminders, notification channels, date shift, notes — implement
    them or remove them from the UI.

---

## What was fixed on 19.10.2026

The changes were not committed. 32 files were touched and 6 modules added (`src/lib/limits.ts`,
`src/lib/errors.ts`, `src/lib/navigation.ts`, `src/store/sync-error-store.ts`,
`src/components/state-screen.tsx`).

| Item | What was done | Verification |
|---|---|---|
| 1. Double back | `router.back()` removed from the four screens; the form performs the return through `goBackOrHome` | On a device: save → one return, no `GO_BACK` in the log |
| 2–4. Silent write rejection | The form no longer loses the error: a shared `sync-error-store` channel + a dialog in the layout; local validation against the rule bounds; amounts rounded to cents | On a device: `1000000000` → "Amount is too large…", the form stays open, no record |
| 3. Listener errors | `onError` by default in every `onSnapshot` (`reportLoadFailure`) | Code + lint |
| 5. `size()` | Item withdrawn: characters, not bytes | Device: 28 Russian letters under a limit of 40 were saved |
| 6. Onboarding | `maxLength` on category and goal, draft validation before `commit`, `createdAt` in the batch, human error text | Code, `tsc`; a full onboarding run was not performed |
| 7. Price 0 | In the list: no charge is written when `price <= 0`, the period still closes; `useSubscriptionCharges` no longer swallows the error and does not block other subscriptions | Device: a subscription for 0 was created, no `PERMISSION_DENIED` in the log |
| 8. Pause | `datesAfterResume` shifts dates on resume if they are in the past | Real code run: pause from 5 February → resume on 10 May yields 5 June instead of three charges |
| 9. Double counting | `monthlySeries` no longer adds the planned subscription cost | Device: "Most in the period" = "Expenses" = 23,00 |
| 10. Day drift | `anchorDay` in the subscription document, `stepFrom` counts from it | Real code run: `31 Jan → 28 Feb → 31 Mar` (was `28 Mar`) |
| 13. Currency | The subscriptions screen takes the currency from the profile | Code |
| 15. Forecast | Trial subscriptions reach "upcoming"; overdue ones reach "will still be charged" on Home | Code |
| 16. Float | `toCents` in the monthly summary, the balance and when saving amounts | Code |
| 18. Editing a record | The historical category is substituted into the form (deleted, subscription charge, old key) | Code |
| 19. Editing without an id | `StateScreen` with a back button instead of an endless spinner | Code |
| 20. Home without a profile | `onError` clears the loading state | Code |
| 22. verify-email | Polling without overlap, paused in the background, "component alive" check, cooldown from zero | Code |
| 24. Android back | `BackHandler` in the layout: from a tab → Home, from Home → exit | Code |
| 27. `router.back()` | `goBackOrHome` everywhere | Code |
| 29. Sign-out | `catch` + error dialog | Code |
| 30. Error texts | Provider codes translated; the developer instruction removed from Google Sign-In | Code |
| 31–32. Parsers | Strict amount parsing (`1.234,56`, `0x10`, `1e5` no longer pass), rounding, `formatAmount(NaN)` | Code |
| 35. Subscription deletion text | The promise to "delete the history" was removed | Code |
| 36. "No categories" | A loading flag in the form | Code |
| 6a. Onboarding on a direct route | The overlay moved from Home to the group layout: until onboarding is complete it covers any route. There are four states (`loading/pending/done/error`); on a profile read error the bar is shown so the user is not left without navigation | Device: with `pending` simulated, the link `fintracker://balance` opens onboarding over "Balance" |

**Deliberately not done:**

- Charge reminders and notification channels (item 14) — these need `expo-notifications` and a native
  client rebuild, a separate task.
- Dark theme (item 23), feed virtualization (item 47), keyboard in sheets (item 24), two modals
  (item 25) — layout, not logic.
- Legacy subscriptions (item 12), `schemaVersion`, migrations, cascade deletion, App Check, indexes,
  pagination (items 38–54) — infrastructure changes requiring Firebase console access and a rules
  deploy.
- The Firestore cache on sign-out (item 28) — needs `terminate`/`clearPersistence` and re-initialisation
  of the client, to be verified separately on a device.
