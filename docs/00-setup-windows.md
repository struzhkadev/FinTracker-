# Настройка окружения и первый запуск (Windows)

Инструкция рассчитана на чистую машину. Команды — для **PowerShell**.
Если какой-то шаг уже выполнен, его можно пропустить: проверочная команда показана в начале шага.

Итог: приложение запускается на Android-эмуляторе, вход через Google работает,
в Firestore появляется документ `users/{uid}`.

---

## Шаг 0. Что уже готово в проекте

Исходный код, зависимости в `package.json`, конфигурация Expo, правила Firestore и CI-скрипты
уже написаны. От вас требуется **только окружение и ключи Firebase** — код писать не нужно.

---

## Шаг 1. Базовые инструменты

```powershell
node -v          # нужен 20 или новее
npm -v
git --version
```

Если чего-то нет:

```powershell
winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
winget install --id Git.Git -e --accept-source-agreements --accept-package-agreements
```

После установки закройте и заново откройте PowerShell.

> В Windows PowerShell по умолчанию запрещены `.ps1`-скрипты, поэтому `npx` и `npm`
> могут падать с ошибкой «выполнение сценариев отключено». Если это произошло —
> используйте `npx.cmd` / `npm.cmd` либо разрешите скрипты один раз:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

---

## Шаг 2. JDK 17

Gradle 9.3.1 (его использует проект) требует минимум JDK 17. Рекомендуемая версия — Temurin 17.

```powershell
winget install --id EclipseAdoptium.Temurin.17.JDK -e --accept-source-agreements --accept-package-agreements
```

Проверьте, куда установилось, и запомните точный путь:

```powershell
Get-ChildItem "C:\Program Files\Eclipse Adoptium" | Select-Object -ExpandProperty FullName
```

Дальше в командах вместо `C:\Program Files\Eclipse Adoptium\jdk-17.0.x-hotspot`
подставьте фактический путь.

---

## Шаг 3. Android Studio и Android SDK

```powershell
winget install --id Google.AndroidStudio -e --accept-source-agreements --accept-package-agreements
```

Запустите Android Studio → **Settings** → **Languages & Frameworks** → **Android SDK**.

**Вкладка SDK Platforms** (включите галочку *Show Package Details* внизу справа):

- ✅ Android 16 (API 36) — именно эту версию требует проект (`compileSdk 36`, `targetSdk 36`)
- ✅ Android SDK Build-Tools **36.0.0**

**Вкладка SDK Tools**:

- ✅ Android SDK Build-Tools
- ✅ Android SDK Command-line Tools (latest)
- ✅ Android SDK Platform-Tools
- ✅ Android Emulator

Нажмите **Apply** и дождитесь загрузки.

> NDK и CMake **не нужны** для обычной сборки этого проекта. Если Gradle попросит —
> Android Studio предложит доустановить их автоматически.

---

## Шаг 4. Переменные окружения

Подставьте свой путь к JDK из шага 2 в первую строку.

```powershell
$jdk = "C:\Program Files\Eclipse Adoptium\jdk-17.0.x-hotspot"
$sdk = "$env:LOCALAPPDATA\Android\Sdk"

# Проверьте, что пути существуют — иначе дальше будет непонятная ошибка Gradle
Test-Path $jdk
Test-Path $sdk

setx JAVA_HOME $jdk
setx ANDROID_HOME $sdk
setx ANDROID_SDK_ROOT $sdk
```

Добавление в `PATH` (безопасный способ, не перезаписывает существующий `PATH`):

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

**Закройте PowerShell и откройте заново** — переменные применяются только в новых процессах.

Проверка:

```powershell
java -version        # должно показать 17.x
adb version
```

---

## Шаг 5. Лицензии Android SDK

```powershell
& "$env:ANDROID_HOME\cmdline-tools\latest\bin\sdkmanager.bat" --licenses
```

Отвечайте `y` на все пункты. Если команда не найдена — вернитесь к шагу 3 и установите
*Android SDK Command-line Tools*.

---

## Шаг 6. Эмулятор Android

**Через интерфейс (надёжнее):** Android Studio → **Device Manager** → **Create Device** →
Pixel 7 → **API 36** → Finish → кнопка ▶ для запуска.

**Через консоль** (необязательно):

```powershell
& "$env:ANDROID_HOME\cmdline-tools\latest\bin\sdkmanager.bat" "system-images;android-36;google_apis;x86_64"
& "$env:ANDROID_HOME\cmdline-tools\latest\bin\avdmanager.bat" create avd -n Pixel7_API36 -k "system-images;android-36;google_apis;x86_64" -d pixel_7
& "$env:ANDROID_HOME\emulator\emulator.exe" -avd Pixel7_API36
```

Проверка, что эмулятор виден:

```powershell
adb devices
```

В списке должно появиться устройство со статусом `device` (не `unauthorized`).

> Если эмулятор тормозит или не стартует, включите виртуализацию в BIOS
> (Intel VT-x / AMD-V) и компонент «Windows Hypervisor Platform».

---

## Шаг 7. Зависимости проекта

```powershell
cd D:\fintracker
npm install
```

Создайте файл с переменными окружения:

```powershell
Copy-Item .env.example .env
```

Значения в `.env` заполним на шаге 8. Переменные с префиксом `EXPO_PUBLIC_`
встраиваются в бандл при старте Metro, поэтому после любого изменения `.env`
нужно перезапускать `npm start`.

---

## Шаг 8. Firebase и вход через Google

Подробная инструкция с точными пунктами меню — **[01-firebase-google-sign-in.md](01-firebase-google-sign-in.md)**.

Порядок важен, и в нём есть ловушка: `npx expo prebuild` **падает**, если в `app.json`
указан `android.googleServicesFile`, а самого файла ещё нет. При этом SHA-1 нужен Firebase
раньше, чем появится keystore.

Ловушка снимается тем, что **debug-keystore в проекте — стандартный, из шаблона React Native**.
Он одинаков у всех и создаётся автоматически при `prebuild`, поэтому отпечаток отладочной
подписи известен заранее:

```
5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25
```

Именно этот SHA-1 вписывайте в Firebase. Проверить, что он совпадает с вашим (например,
если keystore перегенерировали), можно после шага 9:

```powershell
keytool -list -v -keystore android\app\debug.keystore -alias androiddebugkey -storepass android
```

> Сборка подписывается файлом `android/app/debug.keystore`, а **не**
> `%USERPROFILE%\.android\debug.keystore` — это разные хранилища, и отпечатки у них разные.
> `keytool` входит в JDK из шага 2; если команда не найдена, указывайте полный путь:
> `& "$env:JAVA_HOME\bin\keytool.exe" ...`

Дальше по инструкции [01](01-firebase-google-sign-in.md):

1. создать проект Firebase и добавить Android-приложение с package `com.fintracker.app`;
2. добавить SHA-1 и скачать `google-services.json` в корень `D:\fintracker`;
3. включить вход через Google в Firebase Authentication;
4. скопировать **Web Client ID** в `.env`:

```
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=1234567890-abcdefg.apps.googleusercontent.com
```

---

## Шаг 9. Первая сборка

```powershell
cd D:\fintracker
npx expo prebuild --clean
npx expo run:android
```

Что происходит:

- `prebuild` генерирует папку `android/` из `app.json` (она в `.gitignore` и пересоздаётся в любой момент);
- `run:android` собирает APK через Gradle, устанавливает его на запущенный эмулятор и поднимает Metro.

Первая сборка занимает 5–15 минут: Gradle скачивает зависимости.
Эмулятор должен быть уже запущен (шаг 6).

---

## Шаг 10. Ежедневный цикл разработки

| Когда | Что выполнять |
| --- | --- |
| Обычный рабочий день | `npm start` (Metro уже знает про установленное приложение) |
| Изменили `package.json` / добавили нативный модуль | `npx expo run:android` |
| Изменили плагины или `app.json` | `npx expo prebuild --clean` → `npx expo run:android` |
| Изменили `.env` | перезапустить `npm start` |
| Странные ошибки сборки JS | `npx expo start -c` (очистить кэш Metro) |
| Проверить конфигурацию проекта | `npm run doctor` |
| Типы и линтер | `npm run typecheck`, `npm run lint` |

---

## Шаг 11. Проверка, что всё работает

Спринт считается принятым, если выполнены все пункты:

- [ ] `npx expo run:android` завершается успешно, приложение открывается на эмуляторе
- [ ] На экране входа нет красного блока про `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
- [ ] Нажатие «Войти через Google» открывает системный выбор Google-аккаунта
- [ ] После входа открывается главный экран с именем, email и аватаром
- [ ] В Firebase Console → Firestore → коллекция `users` появился документ с вашим `uid`
- [ ] Кнопка «Выйти» возвращает на экран входа
- [ ] Повторный вход **не создаёт второй документ** и не затирает поля
- [ ] В Firebase Console → Firestore → Rules опубликованы правила из `firestore.rules`
- [ ] Подпись внизу главного экрана показывает «Профиль синхронизирован с Firestore»
- [ ] Если выключить интернет на эмуляторе и перезапустить приложение — профиль всё равно отображается
      (подпись меняется на «Офлайн-режим»)

### Публикация правил безопасности Firestore

```powershell
npm install -g firebase-tools
firebase login
cd D:\fintracker
firebase use --add          # выбрать свой проект, задать алиас default
firebase deploy --only firestore:rules
```

Содержимое правил — в [firestore.rules](../firestore.rules). Кратко: пользователь
может читать и изменять **только свой** документ `users/{uid}`.

### Локальные эмуляторы Firebase (необязательно)

Позволяют тестировать без реального облака и не тратить бесплатные квоты:

```powershell
npm run emulators
```

Затем в `.env`:

```
EXPO_PUBLIC_USE_FIREBASE_EMULATOR=1
EXPO_PUBLIC_FIREBASE_EMULATOR_HOST=10.0.2.2
```

и перезапустить `npm start`.

> Вход через реальный Google в эмуляторах Firebase не работает —
> для входа используйте облачный проект, эмуляторы нужны для тестов Firestore.

---

## Если что-то пошло не так

Смотрите [02-troubleshooting.md](02-troubleshooting.md) — там разобраны типовые ошибки:
`DEVELOPER_ERROR`, «модуль не найден», `processDebugGoogleServices`, проблемы с Gradle и `adb`.
