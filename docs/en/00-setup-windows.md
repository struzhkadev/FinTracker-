# Environment setup and first run (Windows)

This guide assumes a clean machine. Commands are for **PowerShell**.
If a step is already done, skip it: every step starts with a command that verifies it.

End result: the app runs on an Android emulator, Google Sign-In works, and a `users/{uid}`
document appears in Firestore.

---

## Step 0. What the project already contains

The source code, dependencies in `package.json`, Expo configuration, Firestore rules and CI
scripts are already written. All you need is the **environment and Firebase keys** — no code.

---

## Step 1. Base tools

```powershell
node -v          # needs 20 or newer
npm -v
git --version
```

If something is missing:

```powershell
winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
winget install --id Git.Git -e --accept-source-agreements --accept-package-agreements
```

Close and reopen PowerShell after installing.

> Windows PowerShell blocks `.ps1` scripts by default, so `npx` and `npm` may fail with
> "running scripts is disabled". If that happens, use `npx.cmd` / `npm.cmd`, or allow scripts once:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

---

## Step 2. JDK 17

Gradle 9.3.1 (used by this project) requires at least JDK 17. The recommended build is Temurin 17.

```powershell
winget install --id EclipseAdoptium.Temurin.17.JDK -e --accept-source-agreements --accept-package-agreements
```

Check where it was installed and remember the exact path:

```powershell
Get-ChildItem "C:\Program Files\Eclipse Adoptium" | Select-Object -ExpandProperty FullName
```

In the commands below, replace `C:\Program Files\Eclipse Adoptium\jdk-17.0.x-hotspot` with the
actual path.

---

## Step 3. Android Studio and the Android SDK

```powershell
winget install --id Google.AndroidStudio -e --accept-source-agreements --accept-package-agreements
```

Open Android Studio → **Settings** → **Languages & Frameworks** → **Android SDK**.

**SDK Platforms tab** (enable *Show Package Details* in the bottom right corner):

- ✅ Android 16 (API 36) — the version this project requires (`compileSdk 36`, `targetSdk 36`)
- ✅ Android SDK Build-Tools **36.0.0**

**SDK Tools tab**:

- ✅ Android SDK Build-Tools
- ✅ Android SDK Command-line Tools (latest)
- ✅ Android SDK Platform-Tools
- ✅ Android Emulator

Press **Apply** and wait for the download.

> NDK and CMake are **not needed** for a normal build of this project. If Gradle asks for them,
> Android Studio will offer to install them automatically.

---

## Step 4. Environment variables

Put your JDK path from step 2 into the first line.

```powershell
$jdk = "C:\Program Files\Eclipse Adoptium\jdk-17.0.x-hotspot"
$sdk = "$env:LOCALAPPDATA\Android\Sdk"

# Make sure both paths exist, otherwise Gradle will fail with a confusing error later
Test-Path $jdk
Test-Path $sdk

setx JAVA_HOME $jdk
setx ANDROID_HOME $sdk
setx ANDROID_SDK_ROOT $sdk
```

Adding to `PATH` (safe way: it does not overwrite the existing `PATH`):

```powershell
$add = @(
  '%JAVA_HOME%\bin',
  '%ANDROID_HOME%\platform-tools',
  '%ANDROID_HOME%\emulator',
  '%ANDROID_HOME%\cmdline-tools\latest\bin'
)
$current = [Environment]::GetEnvironmentVariable('Path', 'User')
$updated = (($current -split ';' | Where-Object { $_ }) + $add) | Select-Object -Unique
[Environment]::SetEnvironmentVariable('Path', ($updated -join ';'), 'User')
```

**Close PowerShell and open it again** — variables only apply to new processes.

Verify:

```powershell
java -version        # must report 17.x
adb version
```

---

## Step 5. Android SDK licences

```powershell
& "$env:ANDROID_HOME\cmdline-tools\latest\bin\sdkmanager.bat" --licenses
```

Answer `y` to everything. If the command is not found, go back to step 3 and install
*Android SDK Command-line Tools*.

---

## Step 6. Android emulator

**Through the UI (more reliable):** Android Studio → **Device Manager** → **Create Device** →
Pixel 7 → **API 36** → Finish → press ▶ to start it.

**Through the console** (optional):

```powershell
& "$env:ANDROID_HOME\cmdline-tools\latest\bin\sdkmanager.bat" "system-images;android-36;google_apis;x86_64"
& "$env:ANDROID_HOME\cmdline-tools\latest\bin\avdmanager.bat" create avd -n Pixel7_API36 -k "system-images;android-36;google_apis;x86_64" -d pixel_7
& "$env:ANDROID_HOME\emulator\emulator.exe" -avd Pixel7_API36
```

Verify that the emulator is visible:

```powershell
adb devices
```

The list must contain a device with status `device` (not `unauthorized`).

> If the emulator is slow or does not start, enable virtualization in the BIOS
> (Intel VT-x / AMD-V) and the "Windows Hypervisor Platform" feature.

---

## Step 7. Project dependencies

```powershell
cd D:\fintracker
npm install
```

Create the environment file:

```powershell
Copy-Item .env.example .env
```

The values in `.env` are filled in during step 8. Variables prefixed with `EXPO_PUBLIC_` are baked
into the bundle when Metro starts, so after any `.env` change you must restart `npm start`.

---

## Step 8. Firebase and Google Sign-In

The detailed walkthrough with exact menu items is
**[01-firebase-google-sign-in.md](01-firebase-google-sign-in.md)**.

The order matters, and there is a trap: `npx expo prebuild` **fails** if `app.json` points at
`android.googleServicesFile` and the file does not exist yet. At the same time Firebase needs the
SHA-1 before a keystore exists.

The trap is avoided by the fact that **the debug keystore in this project is the stock React Native
one**. It is the same on every machine and is generated automatically by `prebuild`, so the debug
signature fingerprint is known in advance:

```
5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25
```

Register exactly this SHA-1 in Firebase. To check that it matches yours (for example if the
keystore was regenerated), run this after step 9:

```powershell
keytool -list -v -keystore android\app\debug.keystore -alias androiddebugkey -storepass android
```

> The build is signed with `android/app/debug.keystore`, **not** with
> `%USERPROFILE%\.android\debug.keystore` — those are different stores with different fingerprints.
> `keytool` ships with the JDK from step 2; if the command is not found, use the full path:
> `& "$env:JAVA_HOME\bin\keytool.exe" ...`

Next, following [01](01-firebase-google-sign-in.md):

1. create a Firebase project and add an Android app with package `com.fintracker.app`;
2. add the SHA-1 and download `google-services.json` into `D:\fintracker`;
3. enable Google Sign-In in Firebase Authentication;
4. copy the **Web Client ID** into `.env`:

```
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=1234567890-abcdefg.apps.googleusercontent.com
```

---

## Step 9. First build

```powershell
cd D:\fintracker
npx expo prebuild --clean
npx expo run:android
```

What happens:

- `prebuild` generates the `android/` folder from `app.json` (it is git-ignored and can be recreated
  at any time);
- `run:android` builds the APK with Gradle, installs it on the running emulator and starts Metro.

The first build takes 5–15 minutes: Gradle downloads its dependencies.
The emulator must already be running (step 6).

---

## Step 10. Day-to-day development cycle

| When | What to run |
| --- | --- |
| Normal working day | `npm start` (Metro already knows about the installed app) |
| Changed `package.json` / added a native module | `npx expo run:android` |
| Changed plugins or `app.json` | `npx expo prebuild --clean` → `npx expo run:android` |
| Changed `.env` | restart `npm start` |
| Strange JS build errors | `npx expo start -c` (clear the Metro cache) |
| Check the project configuration | `npm run doctor` |
| Types and lint | `npm run typecheck`, `npm run lint` |

---

## Step 11. Verify that everything works

The sprint is accepted only if every item below is true:

- [ ] `npx expo run:android` completes and the app opens on the emulator
- [ ] The sign-in screen shows no red block about `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
- [ ] Tapping "Sign in with Google" opens the system Google account picker
- [ ] After signing in, the home screen shows the name, email and avatar
- [ ] Firebase Console → Firestore → `users` collection contains a document with your `uid`
- [ ] "Sign out" returns to the sign-in screen
- [ ] Signing in again does **not** create a second document and does not overwrite fields
- [ ] Firebase Console → Firestore → Rules shows the rules from `firestore.rules`
- [ ] The caption at the bottom of the home screen says the profile is synced with Firestore
- [ ] Disabling the network on the emulator and restarting the app still shows the profile
      (the caption switches to the offline state)

### Publishing Firestore security rules

```powershell
npm install -g firebase-tools
firebase login
cd D:\fintracker
firebase use --add          # pick your project, set the alias "default"
firebase deploy --only firestore:rules
```

The rules themselves are in [firestore.rules](../../firestore.rules). In short: a user can read and
modify **only their own** `users/{uid}` document.

### Local Firebase emulators (optional)

They let you test without a real cloud project and without spending free quotas:

```powershell
npm run emulators
```

Then in `.env`:

```
EXPO_PUBLIC_USE_FIREBASE_EMULATOR=1
EXPO_PUBLIC_FIREBASE_EMULATOR_HOST=10.0.2.2
```

and restart `npm start`.

> Real Google Sign-In does not work against the Firebase emulators — use a cloud project for
> signing in; the emulators are there for Firestore tests.

---

## If something went wrong

See [02-troubleshooting.md](02-troubleshooting.md) — it covers the usual failures:
`DEVELOPER_ERROR`, "module not found", `processDebugGoogleServices`, Gradle and `adb` problems.
