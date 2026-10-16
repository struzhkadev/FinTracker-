# Типовые проблемы и что делать

Сначала быстрая диагностика:

```powershell
cd D:\fintracker
npm run doctor          # конфигурация Expo
npx expo start -c       # Metro с очищенным кэшем
adb devices             # эмулятор/устройство видны?
```

Для проблем именно с Google-входом есть отдельный инструмент от авторов библиотеки:

```powershell
npx @react-native-google-signin/config-doctor
```

Он проверяет SHA-1, package name и конфигурацию OAuth в Firebase/Google Cloud.

---

## Вход через Google

### Экран входа показывает красный блок «Проект ещё не подключён к Firebase»

Не задан `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.

1. Проверьте, что файл `.env` существует: `Test-Path .env`
2. Проверьте, что значение заполнено: `Get-Content .env`
3. Перезапустите Metro — переменные читаются только при старте: `Ctrl+C`, затем `npm start`

### При нажатии кнопки ничего не происходит, список аккаунтов не открывается

Классический признак того, что **SHA-1 не добавлен** в Firebase. Android в этом случае
не выдаёт понятной ошибки — приложение просто «молчит».

1. Получите SHA-1 — именно из `android/app/debug.keystore`, этим ключом подписывается сборка:
   ```powershell
   keytool -list -v -keystore android\app\debug.keystore -alias androiddebugkey -storepass android
   ```
   У стандартного шаблонного keystore отпечаток всегда
   `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`.
2. Firebase Console → **Project settings** → **Your apps** → ваше Android-приложение → **Add fingerprint**
3. **Скачайте `google-services.json` заново** и замените файл в корне проекта
4. Пересоберите нативное приложение:
   ```powershell
   npx expo prebuild --clean
   npx expo run:android
   ```

### Ошибка `DEVELOPER_ERROR` (код 10)

То же самое, что и выше: несовпадение SHA-1, package name или устаревший
`google-services.json`. Проверьте порядок:

- `android.package` в `app.json` = `package_name` в `google-services.json`
  = package name в Firebase Console;
- SHA-1 добавлен **до** скачивания `google-services.json`;
- после добавления отпечатка файл скачан заново;
- выполнены `prebuild --clean` и повторная сборка.

### Вход работал в debug, но не работает в release

У release-сборки **другая** подпись, а значит другой SHA-1. Добавьте отпечаток
release-ключа (или Play App Signing) в Firebase тем же способом.

### Ошибка `GoogleSignin is not available` / модуль `RNGoogleSignin` не найден

Приложение запущено в **Expo Go**. Этот проект использует нативные модули
(Google Sign-In, MMKV, React Native Firebase), которых в Expo Go нет.
Нужен development build: `npx expo run:android`.

### Ошибка `Google не вернул idToken`

Обычно значит, что в `webClientId` попал не тот идентификатор.
Нужен **Web**-клиент (обычно с суффиксом `...apps.googleusercontent.com` из раздела
*Web client (auto created by Google Service)*), а не Android-клиент.

---

## Firebase

### `No Firebase App '[DEFAULT]' has been created` или падение при старте

Не найден или повреждён `google-services.json`:

1. Файл должен лежать **в корне проекта**: `D:\fintracker\google-services.json`
2. Проверьте, что это корректный JSON и что `package_name` совпадает с `app.json`
3. Пересоберите: `npx expo prebuild --clean` → `npx expo run:android`

### `Execution failed for task ':app:processDebugGoogleServices'`

Несовпадение package name. Сравните:

```powershell
node -e "console.log(require('./app.json').expo.android.package)"
node -e "console.log(require('./google-services.json').client[0].client_info.android_client_info.package_name)"
```

Значения обязаны совпадать. Если меняли package — удалите `android/`
и выполните `npx expo prebuild --clean`.

### `PERMISSION_DENIED` при чтении Firestore

Не опубликованы правила или пользователь не авторизован.

```powershell
firebase deploy --only firestore:rules
```

Проверьте, что в `firestore.rules` есть блок `match /users/{userId}` и что чтение
идёт по своему `uid`.

### `The caller does not have permission` / `unavailable` в эмуляторах

Проверьте адрес хоста в `.env`: для Android-эмулятора это `10.0.2.2`
(не `localhost` и не `127.0.0.1`), для физического устройства — IP компьютера
в локальной сети. Убедитесь, что `npm run emulators` запущен.

---

## Сборка и окружение

### `SDK location not found`

Не задан `ANDROID_HOME` или терминал открыт до его установки.
Закройте и откройте PowerShell заново, затем проверьте:

```powershell
$env:ANDROID_HOME
Test-Path $env:ANDROID_HOME
```

### `Unsupported class file major version` / `Requires Java 17` / Gradle падает на старте

`JAVA_HOME` указывает на старую (или слишком новую) JDK.

```powershell
java -version
$env:JAVA_HOME
```

Проект использует Gradle 9.3.1 — нужна JDK 17 (или 21). Выполните шаг 2 и 4 из
[00-setup-windows.md](00-setup-windows.md#шаг-2-jdk-17) и откройте новый терминал.

### `adb devices` показывает `unauthorized`

На экране устройства/эмулятора подтвердите отладку по USB. Если окно не появляется:

```powershell
adb kill-server
adb start-server
```

### `INSTALL_FAILED_UPDATE_INCOMPATIBLE`

На устройстве осталась сборка, подписанная другим ключом:

```powershell
adb uninstall com.fintracker.app
```

### Первая сборка идёт очень долго

Это нормально (5–15 минут): Gradle скачивает зависимости. Ускорить повторные сборки можно,
увеличив память демона в `android/gradle.properties`:

```properties
org.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m
```

### `hermesc.exe ... permission denied` (Windows)

Антивирус блокирует временные файлы сборщика. Добавьте в исключения:

- папку проекта `D:\fintracker`
- `%USERPROFILE%\.gradle`
- `%TEMP%`

### `Unable to resolve module ...`

```powershell
npx expo start -c
```

Если не помогло — переустановите зависимости:

```powershell
Remove-Item -Recurse -Force node_modules
npm install
```

---

## Веб-режим

### `npx expo start --web` падает или приложение пустое

Так и должно быть. Проект использует нативные модули без веб-реализации
(MMKV, Google Sign-In, React Native Firebase). Разработка и проверка — только на
Android-эмуляторе или устройстве. Подробнее — в [README](../README.md#важное-следствие).

---

## Полный сброс нативного проекта

Когда конфигурация запуталась и проще начать с чистого листа:

```powershell
cd D:\fintracker
Remove-Item -Recurse -Force android, .expo
npx expo prebuild --clean
npx expo run:android
```

Папка `android/` генерируется из `app.json` и `google-services.json`, поэтому её
удаление безопасно: `node_modules`, исходники и ключи Firebase не затрагиваются.

---

## Эмулятор

### В полях приложения не печатается русский текст

Это не приложение, а образ эмулятора: в нём включена только английская раскладка
Gboard, и системный язык английский. Русский добавляется в самом эмуляторе:

**Настройки → System → Languages & input → On-screen keyboard → Gboard →
Languages → Add keyboard → Русский.**

После этого русский появляется в текстовых полях (название цели, имя категории,
комментарий). Поля сумм используют цифровую клавиатуру — они русский не
принимают намеренно.

То же ограничение у `adb shell input text`: он умеет только латиницу, поэтому
автоматизация через adb не может вводить русский текст.

### Эмулятор «не видит интернет», Firestore не подключается

Симптомы: «Главная» долго грузится, добавление записи зависает на «Сохраняем…»,
в логах `Unable to resolve host "firestore.googleapis.com"`, при этом
`ping 8.8.8.8` работает.

Причина в DNS эмулятора: он берёт резолверы хоста, а у хоста первыми в списке
могут стоять адреса VPN-адаптера (OpenVPN, WireGuard) — запросы уходят в никуда.
Лечится одним из способов:

1. Выключить VPN на компьютере — этого достаточно.
2. Запустить эмулятор с явным DNS:

   ```powershell
   $env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe -avd Pixel_7_API_34 -dns-server 8.8.8.8
   ```

Проверка: `adb shell ping -c 1 firestore.googleapis.com` должен отвечать
`bytes from`, а не `unknown host`.
