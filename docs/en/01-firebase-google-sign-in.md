# Firebase and Google Sign-In: complete setup

This document covers only what is done in the Firebase and Google Cloud web consoles.
Result: `google-services.json` sits in the project root and `.env` contains
`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.

It assumes you already have the SHA-1 fingerprint
(see [00-setup-windows.md, step 8](00-setup-windows.md#step-8-firebase-and-google-sign-in)).

---

## 1. Create a Firebase project

1. Open <https://console.firebase.google.com/> → **Create a project**.
2. Project name — anything, for example `fintracker`. Google Analytics can be disabled: the current
   sprint does not need it, and Crashlytics/Analytics can be connected later.
3. Wait for the project to be created and open it.

---

## 2. Add an Android app

1. On the project overview page press the **Android** icon.
2. **Android package name** — exactly `com.fintracker.app`
   (the value from `app.json` → `expo.android.package`; use yours if you changed it).
3. Nickname — anything, for example `fintracker-android`.
4. **Debug signing certificate SHA-1** — paste the SHA1 printed by `keytool -list -v` (step 8).
   You may skip it here and add it later, but Google Sign-In will not work until it is added.
5. **Register app** → **Download google-services.json**.
6. Put the file into the project root: `D:\fintracker\google-services.json`
   (next to `package.json`, **not** inside `android/` — that folder is regenerated).

> The file is listed in `.gitignore`, so it never reaches the repository: every developer may have
> their own Firebase project. For CI/EAS builds pass the file separately (a GitHub Actions secret or
> an EAS file secret).

### Adding fingerprints to an existing app

**Project settings** (gear icon) → **General** tab → **Your apps** → your Android app →
**Add fingerprint**. After adding a fingerprint **download `google-services.json` again and replace
the old one** — otherwise Firebase will not see the new fingerprint.

Fingerprints are needed for every signing variant:

| Signature | How to get SHA-1 |
| --- | --- |
| Debug (local development) | `keytool -list -v -keystore android\app\debug.keystore -alias androiddebugkey -storepass android` |
| Release (local or EAS) | `cd android; .\gradlew signingReport` or `eas credentials` |
| Google Play (Play App Signing) | Play Console → **Test and release** → **App integrity** → **App signing key certificate** |

> A debug build is signed with `android/app/debug.keystore` (created by `npx expo prebuild`), **not**
> with `%USERPROFILE%\.android\debug.keystore`. The stock template keystore always has the same
> SHA-1 — `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` — so it can be registered in
> Firebase before the first build.

---

## 3. Enable Google Sign-In

1. Firebase Console → **Build** → **Authentication** → **Get started**.
2. **Sign-in method** tab → **Google** → toggle **Enable**.
3. **Project public-facing name** — the app name the user will see.
4. **Project support email** — your email.
5. **Save**.

Firebase creates the OAuth client automatically — there is **no need** to create the three client
ids (Web / Android / iOS) by hand. The Android client appears once the SHA-1 is added; the iOS one
will be needed when an iOS build is made.

---

## 4. Web Client ID in `.env`

It must be the **Web** client: it is used as the `audience` of the `idToken`.

1. Firebase Console → **Authentication** → **Sign-in method** → **Google** →
   expand **Web SDK configuration** and copy the **Web client ID**.
2. Or Google Cloud Console → <https://console.cloud.google.com/apis/credentials> →
   under **OAuth 2.0 Client IDs** find **Web client (auto created by Google Service)** →
   copy the **Client ID**.

Paste it into `D:\fintracker\.env`:

```
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=1234567890-abcdefghijklmnop.apps.googleusercontent.com
```

This is an identifier, not a secret: it is embedded into the app bundle and that is expected.
The `Client secret` from the same table is **not needed** and must never land in `.env`.

### OAuth consent screen

If signing in shows "Access blocked" or "This app is not verified":

**Google Cloud Console** → **APIs & Services** → **OAuth consent screen**:

- **User type**: External (enough for testing; publishing is not required before release);
- fill in **App name**, **User support email**, **Developer contact information**;
- under **Test users** add the Google accounts you are going to test with while the app is in the
  Testing status.

---

## 5. Firestore

1. Firebase Console → **Build** → **Firestore Database** → **Create database**.
2. Mode — **Production mode** (we provide our own rules).
3. Location — for example `europe-west3` (Frankfurt) or `europe-central2` (Warsaw).
   **The location cannot be changed after creation** — choose deliberately.
4. Once created, open the **Rules** tab and publish the rules from `firestore.rules`
   (see the section below).

Firestore provides an offline cache out of the box: the native SDK stores data on the device, serves
it without a network and syncs changes when connectivity returns. No extra code is needed.

### Publishing the rules

```powershell
npm install -g firebase-tools
firebase login
cd D:\fintracker
firebase use --add         # pick the project, alias: default
firebase deploy --only firestore:rules
```

The rule in [firestore.rules](../../firestore.rules) allows a user to read and modify **only their
own** `users/{uid}` document; everything else is denied. It is worth re-checking by hand: from the
app, try to access someone else's `uid` — you should receive `permission-denied`.

---

## 6. Free tier limits (Spark)

| Product | Free allowance |
| --- | --- |
| Authentication (Google) | Unlimited sign-ins |
| Firestore | 50 000 reads, 20 000 writes, 1 GiB storage **per day** |
| Crashlytics / Analytics | Free, no event limits |

The Firestore daily quota resets at Pacific time. If it is exceeded, database access is blocked until
the end of the day — for an MVP the headroom is huge, but it is worth watching the trend.

To protect against accidental spending, set a budget and an alert in Google Cloud:
**Billing** → **Budgets & alerts**.

---

## 7. Checklist

- [ ] Firebase project created
- [ ] Android app added with package `com.fintracker.app`
- [ ] Debug SHA-1 added under **Project settings → Your apps**
- [ ] `google-services.json` downloaded **after** adding the SHA-1 and placed in the project root
- [ ] Provider **Google** enabled under `Authentication → Sign-in method`
- [ ] Web Client ID copied into `.env` → `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
- [ ] Firestore Database created and the rules from `firestore.rules` published
- [ ] OAuth consent screen filled in (if External / Testing is used)

After that, continue with step 9 of
[00-setup-windows.md](00-setup-windows.md#step-9-first-build).
