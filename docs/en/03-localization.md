# Localization: translating the remaining screens

The infrastructure is ready and working. This file is for whoever continues the translation: it
contains everything needed to translate the next screen mechanically, without breaking the types.

## How it is built

```
src/i18n/
  ru.ts        source of the keys; the TranslationKey type is derived from it
  en.ts        Record<TranslationKey, string> — a forgotten translation is a
               compilation error, not a review remark
  index.ts     useTranslation(), translateNow(), isTranslationKey()
  plurals.ts   Russian declensions (1 день / 2 дня / 5 дней) and English (1 day / 5 days)
  dates.ts     month names (three grammatical cases for ru, one form for en), weekdays
  types.ts     Language = 'ru' | 'en'
```

The language lives in `usePreferencesStore` (MMKV) and is switched in
**Profile → Settings → App language**. `useTranslation()` subscribes to that state, so changing the
language re-renders the screen immediately.

## Screen pattern

```tsx
import { useTranslation } from '@/i18n';

export default function Screen() {
  const { t, language } = useTranslation();

  return <Text>{t('home.greeting', { name: firstName })}</Text>;
}
```

- `t('key')` — a plain string;
- `t('key', { name })` — substitutes `{name}`;
- `plural('days', 5)` — "5 дней" / "5 days";
- `formatMoney(value, currency, language)` — amounts;
- `formatFullDate(date, language)` — dates (from `@/lib/format`).

`language` is only needed where amounts and dates are formatted. Every function in `@/lib/format`
takes the language as an optional last argument, so screens that are not translated yet keep working
in Russian.

## Copy style

The demo UI must be readable at a glance, so:

- a caption, not a paragraph: "Income not set" instead of "Monthly income is not specified — the
  forecast is calculated without a plan";
- do not repeat the screen title in a subtitle: if "Subscriptions" is already written, "Track your
  recurring payments" is not needed;
- an empty state is one short line plus an action, without explaining what will appear after filling
  it in;
- an explanation stays only where the action is unclear without it: errors, destructive operations,
  system permissions;
- long "how it works" texts live in a separate help sheet opened by tap, not on the screen.

## The main rule: interface and data are different things

Only interface text is translated. Names typed by the user are never translated — that is their data.

For presets (categories, currencies, income sources) the document stores a **key**, and the label
comes from the dictionary:

| Data | How to display |
|---|---|
| `category.presetKey` = `category.food` | `t(presetKey)` |
| `Category.presetKey` = `null` (user category) | `category.name` as is |
| `users/{uid}.currency` = `BYN` | `findCurrency(code)?.nameKey` → `t(nameKey)` |
| `income.categoryKey` = `salary` | `t('income.salary')` |

Older documents have no key — then the stored name is shown. No migration is required.

The "key or user text" check is done by `presetLabel(key, fallback, t)` from `@/i18n` (internally
`isTranslationKey`): a key is translated, an old document without a key is shown as is. It is also
needed where the key is assembled from data: `operationTitle()` in `features/balance/logic.ts` takes
`income.salary` from `categoryKey` and the `presetKey` of the expense category — found by
`categoryId`.

Old categories (created before `presetKey` existed) stay in their input language in the English
interface too — for example "Жильё" in the operations feed. The data is correct, the key simply does
not exist. The cure is not translation but a one-off backfill of `presetKey` by name and icon from
`DEFAULT_CATEGORIES`: `updateCategory` does not write the key, so "re-saving the category" will not
help.

## Screen translation checklist

1. Find Russian literals: `Select-String -Path <file> -Pattern "[А-Яа-яЁё]"`
   (comments can be ignored — they are for the team, not the user).
2. Add keys to `ru.ts` and to `en.ts` (the compiler will tell you if one is missing). Group by
   screen: `home.*`, `analytics.*`.
3. Replace literals with `t('…')`, substitutions with parameters.
4. Dates and amounts go through `@/lib/format` with `language`.
5. Verify: `npx tsc --noEmit`, `npx expo lint`, then switch the language in the profile and walk the
   screen.

## What is already translated

Every screen of the app is translated:

- home — `src/app/(app)/index.tsx`, the "What to record?" dialog
  (`components/action-dialog.tsx`), the "Free now" breakdown
  (`features/home/components/free-money-sheet.tsx`) and the date picker
  (`components/calendar-sheet.tsx`);
- analytics — `src/app/(app)/analytics.tsx` in full: headline numbers, category breakdowns,
  dynamics, month comparison, average check, charges calendar and the export block;
- subscriptions — `subscriptions.tsx` and all its components (`summary-card`,
  `subscription-card`, `details-sheet`, `add-subscription-sheet`, `tip-card`,
  `category-filter`) together with `cardLabels()` and `SORT_OPTIONS`/`CATEGORY_LABELS`
  from `features/subscriptions/logic.ts`;
- balance — `balance.tsx`, `balance-card`, `operations-list`, `balance-filter`,
  `money-sheet`;
- goals — `goals.tsx` and `goal-sheet.tsx`;
- categories — `categories.tsx` and `category-sheet.tsx`;
- entry and editing — `add-expense`, `add-income`, `edit-expense`, `edit-income`
  and the shared `MoneyEntryForm`;
- shared dialogs and placeholders — `confirm-dialog`, `message-dialog`,
  `state-screen`, the toast (`toast.tsx`);
- notifications — `features/notifications/plan.ts` (titles and bodies of every
  reminder) and the channel name in `service.ts`;
- error texts — `lib/errors.ts` (Firebase codes), `store/sync-error-store.ts`,
  `features/auth/google-sign-in.ts`;
- onboarding, sign-in, sign-up, email verification, profile — including the blocks added by the
  latest merge: currency, sync status, notifications and the balance/income hint.

Together with the screens, the labels they use are translated:

- `cardLabels()` in `features/subscriptions/logic.ts` — the bottom line of a subscription card
  (language is an optional last argument, as in `@/lib/format`);
- `operationTitle()` in `features/balance/logic.ts` — operation names by preset key;
- `formatIsoDate(iso, language)` in `features/finance/model.ts` — the goal deadline;
- month names and chart labels — in `@/i18n/dates`: `formatMonthTitle`, `formatMonthInSentence`
  ("в октябре 2026" / "in October 2026"), `shortMonthLabels`. Local month arrays are gone, as is
  `monthTitle()` from `features/analytics/logic.ts` — screens take dates from `@/i18n/dates`;
- `monthlySeries()` and `compareMonths()` accept `language`.

Functions that produce labels take `language` as an optional last argument. The screen that calls
them passes the language from `useTranslation()`. Code outside React (repositories, the notification
scheduler, error handlers) takes it through `translateNow()`.

Category names in reports ("Spending by category", "Average check") are translated by `presetKey`,
which is why `analytics.tsx` has the `expenseCategoryLabel()` resolver: it also substitutes
`category.subscriptions` for the service charge category.

## Details that must not be lost

- **Category chips in entry forms.** `MoneyEntryCategory` carries `presetKey`; the form displays
  `presetLabel(...)` but still writes `name` from the document into `categoryName`. Otherwise the
  database would hold a name in the input language and it would "freeze". The same rule applies to
  `CategoryInput.presetKey` when adding a suggested category on the Categories screen.
- **Income.** In an income document `categoryKey` is the source key (`salary`), not the category id.
  `add-income`/`edit-income` translate the selected category id into its key via `presetKey`
  (`income.salary` → `salary`); a user category has no key, so the id stays and the label comes from
  `name`.
- **User data is not translated.** A renamed preset category loses its `presetKey` (see
  `category-sheet.tsx`): after editing it is user text. Old categories without `presetKey` also stay
  in their input language.
- **Backfill of old categories.** Documents created before `presetKey` existed have no key: in the
  English interface "Жильё" stays "Жильё". The cure is a one-off backfill of `presetKey` by name and
  icon from `DEFAULT_CATEGORIES`; `updateCategory` does not write the key itself, so "re-saving the
  category" will not help.
- **Notifications.** The text is fixed at planning time, so `NotificationInput` carries `language`
  and the scheduler rebuilds the schedule when the language changes.
- **CSV stays Russian** and does not depend on the interface language — `;` separator, decimal comma,
  Russian headers. That way the file opens in Excel with a Russian locale without an import wizard;
  it is a data export, not a screen (see `buildMonthCsv`).

Deliberately left untranslated: service values of the data (default labels for corrupted documents
such as "No category") and developer-facing messages (`lib/env.ts`, `console.warn`).

## How to add a third language

1. Add the code to `LANGUAGES` (`src/i18n/types.ts`).
2. Create `src/i18n/<code>.ts` with `Record<TranslationKey, string>` — the compiler will list every
   missing key.
3. Add the dictionary to `DICTIONARIES` (`src/i18n/index.ts`).
4. Add the plural forms to `PLURALS` and the names to `MONTHS`/`WEEKDAYS`.

The switcher appears in the profile automatically — it is built from `LANGUAGES`.
