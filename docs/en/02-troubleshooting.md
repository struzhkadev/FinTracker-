# Common problems and what to do

Start with quick diagnostics:

```powershell
cd D:\fintracker
npm run doctor          # Expo configuration
npx expo start -c       # Metro with a cleared cache
adb devices             # is the emulator/device visible?
```

For problems specific to Google Sign-In there is a dedicated tool from the library authors:

```powershell
npx @react-native-google-signin/config-doctor
```

It checks the SHA-1, the package name and the OAuth configuration in Firebase/Google Cloud.

---

## Google Sign-In

### The sign-in screen shows a red block saying the project is not connected to Firebase

`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` is not set.

1. Make sure `.env` exists: `Test-Path .env`
2. Make sure the value is filled in: `Get-Content .env`
3. Restart Metro — variables are read only at start: `Ctrl+C`, then `npm start`

### Pressing the button does nothing and the account list never opens

This is the classic sign that **the SHA-1 is not added** to Firebase. In that case Android gives no
useful error — the app simply stays silent.

1. Obtain the SHA-1 — from `android/app/debug.keystore`, the key the build is signed with:
   ```powershell
   keytool -list -v -keystore android\app\debug.keystore -alias androiddebugkey -storepass android
   ```
   The stock template keystore always has the fingerprint
   `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`.
2. Firebase Console → **Project settings** → **Your apps** → your Android app → **Add fingerprint**
3. **Download `google-services.json` again** and replace the file in the project root
4. Rebuild the native app:
   ```powershell
   npx expo prebuild --clean
   npx expo run:android
   ```

### `DEVELOPER_ERROR` (code 10)

The same as above: a mismatched SHA-1, a wrong package name, or a stale `google-services.json`.
Check the order of operations:

- `android.package` in `app.json` = `package_name` in `google-services.json`
  = package name in the Firebase Console;
- the SHA-1 was added **before** downloading `google-services.json`;
- the file was downloaded again after adding the fingerprint;
- `prebuild --clean` ran and the app was rebuilt.

### Sign-in worked in debug but not in release

A release build has a **different** signature, therefore a different SHA-1. Add the release key
fingerprint (or Play App Signing) to Firebase the same way.

### `GoogleSignin is not available` / module `RNGoogleSignin` not found

The app is running in **Expo Go**. This project uses native modules (Google Sign-In, MMKV, React
Native Firebase) that Expo Go does not contain. A development build is required:
`npx expo run:android`.

### Error `Google did not return an idToken`

It usually means `webClientId` holds the wrong identifier. It must be the **Web** client (usually
`...apps.googleusercontent.com` from *Web client (auto created by Google Service)*), not the Android
client.

---

## Firebase

### `No Firebase App '[DEFAULT]' has been created` or a crash on startup

`google-services.json` is missing or broken:

1. The file must be **in the project root**: `D:\fintracker\google-services.json`
2. Make sure it is valid JSON and that `package_name` matches `app.json`
3. Rebuild: `npx expo prebuild --clean` → `npx expo run:android`

### `Execution failed for task ':app:processDebugGoogleServices'`

Mismatched package name. Compare:

```powershell
node -e "console.log(require('./app.json').expo.android.package)"
node -e "console.log(require('./google-services.json').client[0].client_info.android_client_info.package_name)"
```

The values must be identical. If the package was changed, delete `android/` and run
`npx expo prebuild --clean`.

### `PERMISSION_DENIED` when reading Firestore

Either the rules are not published or the user is not authorized.

```powershell
firebase deploy --only firestore:rules
```

Check that `firestore.rules` contains a `match /users/{userId}` block and that the read uses your
own `uid`.

### `The caller does not have permission` / `unavailable` with the emulators

Check the host in `.env`: for the Android emulator it is `10.0.2.2` (not `localhost` and not
`127.0.0.1`), for a physical device — the computer's LAN IP. Make sure `npm run emulators` is
running.

---

## Build and environment

### `SDK location not found`

`ANDROID_HOME` is not set, or the terminal was opened before it was set.
Close and reopen PowerShell, then check:

```powershell
$env:ANDROID_HOME
Test-Path $env:ANDROID_HOME
```

### `Unsupported class file major version` / `Requires Java 17` / Gradle fails at startup

`JAVA_HOME` points at an old (or too new) JDK.

```powershell
java -version
$env:JAVA_HOME
```

The project uses Gradle 9.3.1 — it needs JDK 17 (or 21). Repeat steps 2 and 4 from
[00-setup-windows.md](00-setup-windows.md#step-2-jdk-17) and open a new terminal.

### `adb devices` shows `unauthorized`

Confirm USB debugging on the device/emulator screen. If the dialog never appears:

```powershell
adb kill-server
adb start-server
```

### `INSTALL_FAILED_UPDATE_INCOMPATIBLE`

A build signed with a different key is still installed on the device:

```powershell
adb uninstall com.fintracker.app
```

### The first build takes a very long time

That is expected (5–15 minutes): Gradle is downloading dependencies. Later builds can be sped up by
giving the daemon more memory in `android/gradle.properties`:

```properties
org.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m
```

### `hermesc.exe ... permission denied` (Windows)

The antivirus is blocking the bundler's temporary files. Add these to its exclusions:

- the project folder `D:\fintracker`
- `%USERPROFILE%\.gradle`
- `%TEMP%`

### `Unable to resolve module ...`

```powershell
npx expo start -c
```

If that does not help, reinstall the dependencies:

```powershell
Remove-Item -Recurse -Force node_modules
npm install
```

---

## Web mode

### `npx expo start --web` fails or the app is blank

That is expected. The project uses native modules with no web implementation (MMKV, Google Sign-In,
React Native Firebase). Development and testing happen on an Android emulator or a device only.
More on this in the [README](../../README.md#why-not-expo-go-and-why-not-web).

---

## Full reset of the native project

When the configuration is tangled and starting clean is easier:

```powershell
cd D:\fintracker
Remove-Item -Recurse -Force android, .expo
npx expo prebuild --clean
npx expo run:android
```

The `android/` folder is generated from `app.json` and `google-services.json`, so deleting it is
safe: `node_modules`, the sources and the Firebase keys are untouched.

---

## Emulator

### Russian text cannot be typed into the app's fields

This is not the app but the emulator image: it only has the English Gboard layout, and the system
language is English. Russian is added inside the emulator itself:

**Settings → System → Languages & input → On-screen keyboard → Gboard →
Languages → Add keyboard → Russian.**

After that Russian appears in text fields (goal name, category name, comment). Amount fields use a
numeric keyboard and intentionally do not accept it.

The same limitation applies to `adb shell input text`: it only handles Latin characters, so adb
automation cannot type Russian.

### The emulator "has no internet" and Firestore does not connect

Symptoms: Home loads for a long time, adding a record hangs on "Saving…", the logs show
`Unable to resolve host "firestore.googleapis.com"`, while `ping 8.8.8.8` works.

The cause is the emulator's DNS: it inherits the host's resolvers, and the host may list VPN adapter
addresses (OpenVPN, WireGuard) first — requests then go nowhere. There are two fixes:

1. Turn the VPN off on the computer — that is enough.
2. Start the emulator with an explicit DNS:

   ```powershell
   $env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe -avd Pixel_7_API_34 -dns-server 8.8.8.8
   ```

Verify: `adb shell ping -c 1 firestore.googleapis.com` must answer `bytes from`, not
`unknown host`.
