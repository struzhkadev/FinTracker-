# FinTracker

A mobile app for personal finance: subscriptions, expenses, income, spending limits, savings goals
and reminders. Built with React Native + Expo SDK 57, native Firebase and offline-first storage.

<p align="center">
  <img src="screenshots/135-home.png" width="200" alt="Home screen" />
  <img src="screenshots/137-subscriptions.png" width="200" alt="Subscriptions screen" />
  <img src="screenshots/136-analytics.png" width="200" alt="Analytics screen" />
  <img src="screenshots/134-apk-signin.png" width="200" alt="Sign-in screen" />
</p>

> App version **1.0.0** (see `app.json`). All screens are implemented: sign-in, onboarding, home,
> balance, analytics, subscriptions, goals, categories, notifications and profile.

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Requirements](#requirements)
- [Installation from scratch](#installation-from-scratch)
- [Environment variables](#environment-variables)
- [Firebase and Google Sign-In](#firebase-and-google-sign-in)
- [Commands](#commands)
- [Release APK build](#release-apk-build)
- [Project structure](#project-structure)
- [Architecture](#architecture)
- [Data model](#data-model)
- [Design system](#design-system)
- [Localization](#localization)
- [Quality checks](#quality-checks)
- [Documentation index](#documentation-index)
- [Limitations and known behaviours](#limitations-and-known-behaviours)

---

## Features

| Screen | What it does |
| --- | --- |
| **Sign-in** (`(auth)`) | Google Sign-In (native account picker), email + password, sign-up, password reset |
| **Email verification** | Dedicated screen while the address is unconfirmed, with resend |
| **Onboarding** | Currency → opening balance and monthly income → categories → first goal; skipped once completed |
| **Home** | "Available this month" with a full breakdown, four quick actions, upcoming payments, reminders, recent goals, and a calculator |
| **Balance** | Live balance, month navigation, filters (all / income / expense / subscriptions), search, operations feed grouped by day, edit and delete entries |
| **Analytics** | Spending by category (donut), month-over-month dynamics, payments calendar, limits and overruns |
| **Subscriptions** | List with category filters, monthly summary (count and total), service cards, details, pause, cancel, date shift, charge history |
| **Goals** | Progress cards, deposit and withdraw, separate list-editing mode |
| **Categories** | Three tabs (income / expense / subscriptions), create, rename, icon, monthly limit, delete |
| **Notifications** | What the app is going to remind you about, filtered by the sections you enabled |
| **Profile** | Account, "My funds", notification settings per section, categories, currency, language, sign out |

Under the hood: subscriptions are charged into the expense journal automatically, reminders are
scheduled locally with `expo-notifications`, Firestore works offline with a cache badge, and the UI
is fully localized in Russian and English.

## Tech stack

| Layer | Technology | Version | Why |
| --- | --- | --- | --- |
| Platform | Expo SDK | ~57.0.27 | Single codebase, predictable set of native modules |
| Runtime | React Native | 0.86.3 | New architecture, React Compiler enabled |
| Language | TypeScript | ~6.0.3 | Strict mode; routes and translation keys are checked by the compiler |
| UI library | React | 19.2.3 | Required by RN 0.86 |
| Navigation | expo-router | ~57.0.25 | File-based routing + `Stack.Protected` instead of manual redirects |
| Backend | `@react-native-firebase/app`, `auth`, `firestore` | ^26.4.0 | **Native** SDK — the only one that gives Firestore offline persistence on mobile |
| Auth | `@react-native-google-signin/google-signin` | ^16.1.5 | Native account picker, `idToken` → Firebase session |
| State | Zustand | ^5.0.15 | No providers, minimal boilerplate |
| Fast storage | react-native-mmkv | ^4.3.2 | Synchronous settings reads at startup |
| Notifications | expo-notifications | ~57.0.23 | Local reminders; schedule is rebuilt from data |
| Fonts | `@expo-google-fonts/rubik` + expo-font | ^0.4.2 | Rubik ships inside the JS bundle — no native rebuild needed for the font |
| Icons | `@expo/vector-icons` (Feather, MaterialCommunityIcons) | ^15.0.2 | Standard icon set instead of hand-drawn glyphs |
| Vector graphics | react-native-svg | 15.15.4 | Progress rings, donut charts, the sign-out tile |
| Charts | react-native-gifted-charts | ^1.4.81 | Bar charts in analytics |
| Blur | expo-blur | ~57.0.3 | Floating navigation bar with a glass circle |
| Animation | react-native-reanimated + worklets | 4.5.1 / 0.10.1 | Gestures and transitions |
| Gestures | react-native-gesture-handler | ~2.32.0 | Swipe actions on subscription cards |
| Build | expo-dev-client + `expo run:android` | ~57.0.19 | Expo Go is not an option: the modules are native |

### Why not Expo Go, and why not web

MMKV, Google Sign-In and React Native Firebase have no web implementation, and Expo Go does not
contain this project's native modules. Development therefore happens on an Android emulator or a
physical device through a **development build**. `npx expo start --web` will not build for this
project.

---

## Requirements

| Tool | Version | Purpose |
| --- | --- | --- |
| Node.js | 20+ (verified on 24.x) | Metro, Expo CLI, npm |
| npm | 10+ | Ships with Node |
| JDK | **17** (Temurin) | Gradle and the Android Gradle Plugin |
| Android Studio | any current | SDK, Build-Tools, emulator |
| Android SDK Platform | 36 | `compileSdk` / `targetSdk` |
| Build-Tools | 36.0.0 | APK build |
| Git | — | Cloning the repository |

Operating system: Windows (primary, see [docs/00-setup-windows.md](docs/00-setup-windows.md), in
Russian), macOS or Linux. iOS builds require macOS with Xcode.

## Installation from scratch

Full environment setup (JDK, Android SDK, emulator, licences, `ANDROID_HOME` / `JAVA_HOME`) is
described step by step in **[docs/00-setup-windows.md](docs/00-setup-windows.md)** (Russian).

If the environment is ready, the project comes up like this:

```bash
git clone https://github.com/Arsenka22/FinTracker-.git
cd FinTracker-

npm install                       # JS dependencies

cp .env.example .env              # then fill in EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID

# put google-services.json from the Firebase console into the project root
# (next to package.json; the path is set in app.json → android.googleServicesFile)

npx expo prebuild --clean         # generate android/ from app.json and plugins
npx expo run:android              # build the dev client and launch it on a device/emulator
```

After that, day-to-day work only needs:

```bash
npm start                         # Metro + dev client
```

A native rebuild is required only after changing native dependencies or plugins
(`npm run prebuild`, then `npm run android` again).

### Files that must exist locally

```
.env                      # local variables, never committed
google-services.json      # Firebase config, never committed
android/                  # generated by prebuild, never committed
```

## Environment variables

All variables live in `.env` (template: [.env.example](.env.example)). The `EXPO_PUBLIC_` prefix
means the value is baked into the JS bundle, so **no private keys may be stored here**.

| Variable | Required | Purpose |
| --- | --- | --- |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Yes, for Google Sign-In | Web Client ID from the Google Cloud Console. Without it Google Sign-In returns no `idToken` |
| `EXPO_PUBLIC_USE_FIREBASE_EMULATOR` | No | `1` — run against local Firebase Emulator Suite instead of the cloud project |
| `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST` | No | Emulator host: `10.0.2.2` for the Android emulator, the machine's LAN IP for a physical device |

Values are read in `src/lib/env.ts`, which also produces a human-readable error when the Google
client id is missing.

## Firebase and Google Sign-In

The complete walkthrough with console screenshots is in
**[docs/01-firebase-google-sign-in.md](docs/01-firebase-google-sign-in.md)** (Russian).
Short checklist:

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Add an Android app with package `com.fintracker.app` (see `app.json`).
3. Put `google-services.json` into the project root.
4. Enable **Authentication → Google** and **Firestore Database**.
5. Deploy the rules: `firebase deploy --only firestore:rules`.
6. Copy the **Web Client ID** (Google Cloud Console → Credentials) into `.env`.

### Local emulators

Instead of the cloud project you can work against the Firebase Emulator Suite:

```bash
npm run emulators                 # Auth on :9099, Firestore on :8080
# then in .env: EXPO_PUBLIC_USE_FIREBASE_EMULATOR=1
```

Configuration lives in [firebase.json](firebase.json). Accounts are created inside the emulator and
never touch the real project.

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Metro + development build (`expo start --dev-client`) |
| `npm run android` | Build the native project and launch it (`expo run:android`) |
| `npm run prebuild` | Recreate `android/` from `app.json` (after changing plugins) |
| `npm run typecheck` | `tsc --noEmit` — types, routes, translation keys |
| `npm run lint` | ESLint (`eslint-config-expo`) |
| `npm run doctor` | `expo-doctor` — project configuration check |
| `npm run emulators` | Firebase Auth + Firestore emulators |
| `powershell -File scripts\build-android.ps1` | Release APK into `dist/` (see below) |

## Release APK build

```bash
powershell -ExecutionPolicy Bypass -File scripts\build-android.ps1
# output: dist/FinTracker-<version>.apk
```

The script can target a specific version and set of architectures:

```bash
powershell -ExecutionPolicy Bypass -File scripts\build-android.ps1 -Version 1.0.1 -Architectures arm64-v8a
```

Why it exists: on some machines the NDK compiler cannot write object files into `node_modules`,
while native modules build them exactly there. For the duration of the build the script replaces
`android/.cxx` and `android/build` with junctions pointing to `native-build/`, stops Metro (its file
watcher breaks while the junctions are active) and restores everything afterwards. The version
written into the APK is taken from `app.json`.

### Signing

The release build is signed with its own keystore, not with the debug key:

| Item | Path |
| --- | --- |
| Keystore | `credentials/fintracker-release.jks` (git-ignored, never committed) |
| Passwords and alias | `credentials/keystore.properties` (git-ignored) |
| Applies it to Gradle | [`plugins/with-release-signing.js`](plugins/with-release-signing.js) |

The plugin is registered in `app.json`, so the signing configuration is re-applied on every
`expo prebuild --clean` — no manual edits inside the generated `android/` folder. If
`credentials/keystore.properties` is missing (fresh clone), the plugin prints a warning and the
release build falls back to the debug key, so the project still builds.

Create your own keystore:

```bash
powershell -ExecutionPolicy Bypass -File scripts\create-release-keystore.ps1
```

**Google Sign-In needs the new fingerprint.** After creating or changing the keystore, take its
SHA-1 and add it to Firebase Console → Project settings → Your apps → `com.fintracker.app` →
**Add fingerprint**. Without it Google Sign-In fails with `DEVELOPER_ERROR` (code 10).

```bash
keytool -list -v -keystore credentials\fintracker-release.jks -alias fintracker -storepass <password>
```

An APK signed with a different key cannot be installed over the previous one:
`adb uninstall com.fintracker.app` first.


## Project structure

```
src/
  app/                       Expo Router routes (file = screen)
    _layout.tsx              root: fonts, auth session, Stack.Protected
    (auth)/                  sign-in and sign-up
    (app)/                   authenticated area with the bottom navigation
      _layout.tsx            page gradient, tab bar, onboarding, toasts, error dialog
      index.tsx              Home
      balance.tsx            Balance
      analytics.tsx          Analytics
      subscriptions.tsx      Subscriptions
      subscription-profile.tsx  Subscription details
      goals.tsx              Goals
      notifications.tsx      Notifications
      categories.tsx         Categories
      profile.tsx            Profile
      add-*.tsx / edit-*.tsx Expense and income forms
    verify-email.tsx         Email verification
    +not-found.tsx           404 fallback
  components/                shared UI primitives
  features/                  domain logic and components
    analytics/               reports, charts, payments calendar
    auth/                    Google Sign-In, email/password, error mapping
    balance/                 live balance, operations feed
    categories/              category sheet
    expenses/ incomes/       repositories and record types
    finance/                 categories and goals model, currencies, collections
    goals/                   goal sheet
    home/                    Home blocks: hero, quick actions, payments, calculator
    money/                   single monthly summary calculation
    notifications/           reminder plan, scheduling, notification card
    onboarding/              first-run flow
    profile/                 profile cards
    subscriptions/           subscriptions model, logic, repository, screens
    user/                    users/{uid} document
  i18n/                      ru/en dictionaries, plurals, dates
  lib/                       firebase, env, formatting, errors, navigation, limits
  store/                     Zustand: session, preferences, connection, toasts, sync errors
  theme/                     design tokens, fonts, legacy palette
  types/                     asset declarations
assets/
  Icons/                     navigation icons: SVG sources + PNG for RN
  images/                    app icon, splash, adaptive icon
  services/                  subscription service logos
  ui/                        page gradient, balance card pattern
docs/                        guides (see the documentation index)
screenshots/                 screenshots for docs and reviews
scripts/build-android.ps1    release APK build
firestore.rules              security rules
firebase.json                emulator configuration
app.json                     Expo manifest
```

## Architecture

Full description of layers, data flows and conventions:
**[docs/04-architecture.md](docs/04-architecture.md)**. In short:

- **Routes stay thin.** A screen subscribes to a repository, renders state and sends actions back
  to the repository. Business rules live in `features/*/logic.ts`, data access in
  `features/*/repository.ts`.
- **Data arrives through subscriptions only.** Every repository returns an `unsubscribe` function;
  screens re-render on their own, there is no manual refetch.
- **Offline-first.** Firestore delivers the local cache first; `connection-store` exposes an
  "offline" flag, and the UI shows a badge plus clock marks next to cached entries.
- **One arithmetic core.** The month summary, live balance and free money are computed in
  `features/money/logic.ts` and `features/balance/logic.ts`, so Home, Balance and Analytics always
  show the same numbers.
- **Errors are explained.** `toUserMessage` turns a thrown value into human text; local failures are
  shown in a dialog, background ones (a write rejected after the sheet was closed) go through
  `sync-error-store`.

## Data model

Everything lives under the user's own branch, so security rules are written once for `users/{uid}`.

```
users/{uid}
  uid, email, displayName, photoURL, currency, monthlyIncome, currentBalance,
  onboardingCompleted, notificationsEnabled, notificationTopics,
  createdAt
  categories/{id}       name, icon, isCustom, presetKey, kind (expense|income), limit
  goals/{id}            title, targetAmount, savedAmount, deadline, currency
  subscriptions/{id}    name, serviceKey, category, plan, price, period,
                        nextPaymentAt, endsAt, anchorDay, isTrial, isCancelled,
                        isPaused, canPause, note, reminderDays, color, badge, createdAt
  expenses/{id}         amount, categoryId, categoryName, categoryIcon, comment,
                        spentAt, source (manual|subscription), subscriptionId
  incomes/{id}          amount, categoryKey, categoryName, categoryIcon, comment, receivedAt
```

Rules in [firestore.rules](firestore.rules): every user can read and write only their own branch,
`uid` and `createdAt` are immutable, deleting the profile from the client is forbidden, and record
fields are validated by type and range. Document shapes are parsed in `features/*/repository.ts`,
which also converts `Timestamp` to `Date`.

## Design system

Detailed reference: **[docs/05-design-system.md](docs/05-design-system.md)**. In short:

- **Tokens** — `src/theme/design.ts` (colors picked from the designer's mockups, plus the shared
  card shadow) and `src/theme/fonts.ts`.
- **Font** — Rubik (400/500/600/700), loaded from the npm package before the first frame.
- **Page background** — a vertical gradient, `assets/ui/page-gradient.png`, stretched over the whole
  content area; its last stop is `#CFDFFA`, which is also the color behind the navigation bar.
- **Icons** — `@expo/vector-icons` (Feather, MaterialCommunityIcons) and vector shapes drawn with
  `react-native-svg`; navigation icons were delivered as SVG in `assets/Icons`.
- **Layout rules** — page padding 18, screen title 30 (Rubik Bold), cards with radius 20–24 and a
  soft blue shadow, bottom sheets with a 26 radius.

## Localization

Russian and English. Dictionaries live in `src/i18n/ru.ts` (source of keys) and `src/i18n/en.ts`;
the compiler enforces that both contain exactly the same key set, so a missing translation is a type
error, not a raw key on screen.

- Inside components: `useTranslation()` → `t('key')`.
- Outside React: `translateNow('key')`.
- Plurals: `formatPlural('days', 5, language)`.
- User data is never translated: `presetLabel()` translates preset keys only.

How the system works, how to translate remaining screens and how to add a third language:
[docs/03-localization.md](docs/03-localization.md) (Russian).

## Quality checks

Run these before pushing — the same set is used to verify a build without an emulator:

```bash
npm run typecheck                                              # types
npm run lint                                                   # code style
npx expo export --platform android --output-dir .tmp/export     # JS bundle
npm run doctor                                                 # Expo configuration
```

`expo export` needs no device and catches broken imports, routes and assets much faster than a
native build.

## Documentation index

| Document | Language | Contents |
| --- | --- | --- |
| [docs/README.md](docs/README.md) | EN | Documentation index, folder layout and reading order |
| [docs/04-architecture.md](docs/04-architecture.md) | EN | Layers, data flow, Firestore schema, conventions, how to add a feature |
| [docs/05-design-system.md](docs/05-design-system.md) | EN | Tokens, fonts, components, layout rules, assets |
| [docs/en/00-setup-windows.md](docs/en/00-setup-windows.md) | EN | Windows setup: JDK, Android SDK, emulator, first build |
| [docs/en/01-firebase-google-sign-in.md](docs/en/01-firebase-google-sign-in.md) | EN | Firebase project, Android app, Google Sign-In, Firestore, Spark limits |
| [docs/en/02-troubleshooting.md](docs/en/02-troubleshooting.md) | EN | Common failures: sign-in, Firebase, Gradle, emulator, full reset |
| [docs/en/03-audit.md](docs/en/03-audit.md) | EN | Audit report: bugs, risks, business logic, fixes applied |
| [docs/en/03-localization.md](docs/en/03-localization.md) | EN | Localization internals and adding a language |
| [docs/00-setup-windows.md](docs/00-setup-windows.md) | RU | Original: Windows setup |
| [docs/01-firebase-google-sign-in.md](docs/01-firebase-google-sign-in.md) | RU | Original: Firebase and Google Sign-In |
| [docs/02-troubleshooting.md](docs/02-troubleshooting.md) | RU | Original: troubleshooting |
| [docs/03-audit.md](docs/03-audit.md) | RU | Original: audit report |
| [docs/03-localization.md](docs/03-localization.md) | RU | Original: localization |
| [assets/services/README.txt](assets/services/README.txt) | RU | How to add a subscription service logo |
| [assets/ui/README.md](assets/ui/README.md) | RU | What the images in `assets/ui` are for |

## Limitations and known behaviours

- **Only Android has been verified on a device.** The iOS build has not been tested (requires macOS
  and Xcode).
- **Web is not supported** — see the stack section.
- **No currency conversion.** The profile currency defines how amounts are formatted, while goals and
  subscriptions keep their own currency; amounts are deliberately not converted, so numbers never
  silently change meaning.
- **`npm run emulators`** requires the Firebase CLI to be installed.
- **`screenshots/`** contains working review shots; they are not bundled into the release APK.
