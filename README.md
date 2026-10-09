# FinTracker

Мобильное приложение для учёта подписок, расходов, лимитов и целей.
React Native (Expo SDK 57) + Firebase. Offline-first.

> Проект находится в состоянии **скелета первого спринта**: работает вход через Google,
> создаётся документ пользователя в Firestore, приложение переживает перезапуск без сети.
> Бизнес-функциональность (подписки, расходы, лимиты, цели) ещё не реализована.

---

## Что уже реализовано

| Возможность | Где смотреть |
| --- | --- |
| Вход через Google (нативный пикер → idToken → сессия Firebase) | [src/features/auth/google-sign-in.ts](src/features/auth/google-sign-in.ts) |
| Автоматический роутинг: вошёл → `(app)`, не вошёл → `(auth)` | [src/app/_layout.tsx](src/app/_layout.tsx) |
| Создание `users/{uid}` при первом входе (идемпотентно) | [src/features/user/user-document.ts](src/features/user/user-document.ts) |
| Офлайн-режим Firestore (нативный кэш, индикатор в UI) | [src/lib/firebase.ts](src/lib/firebase.ts) |
| Настройки в MMKV через Zustand `persist` | [src/lib/storage.ts](src/lib/storage.ts), [src/store/preferences-store.ts](src/store/preferences-store.ts) |
| Тема (светлая/тёмная/системная) | [src/theme/index.ts](src/theme/index.ts) |
| Правила безопасности Firestore | [firestore.rules](firestore.rules) |
| Локальные эмуляторы Firebase | [firebase.json](firebase.json), `npm run emulators` |

## Стек и почему именно он

| Слой | Технология | Почему |
| --- | --- | --- |
| Платформа | Expo SDK 57, React Native 0.86, TypeScript 6 | Один код на iOS и Android, актуальный стабильный SDK |
| Навигация | Expo Router 57 (файловая) | Группы маршрутов + `Stack.Protected` дают защиту экранов без ручных редиректов |
| Firebase | `@react-native-firebase/app/auth/firestore` 26 | **Нативный** SDK. JS-SDK (`firebase`) на мобильных не умеет офлайн-персистентность Firestore — а она нужна по требованиям |
| Вход | `@react-native-google-signin/google-signin` 16 | Нативный выбор аккаунта; требует development build |
| Состояние | Zustand 5 | Минимум кода, без провайдеров |
| Быстрое хранилище | react-native-mmkv 4 | Синхронное чтение настроек, работает офлайн |
| Сборка | `expo-dev-client` + `expo run:android` | Expo Go не поддерживает нативные модули проекта |

### Важное следствие

Из-за нативных модулей **Expo Go и `expo start --web` для этого проекта не подходят**:
`expo start --web` не соберётся, потому что MMKV, Google Sign-In и React Native Firebase
не имеют веб-реализации. Разработка ведётся на Android-эмуляторе или физическом устройстве
через development build.

## Требования

- Node.js 20+ (проверено на 24.21.0)
- JDK 17 (Temurin)
- Android Studio + Android SDK Platform 36, Build-Tools 36.0.0
- Windows, macOS или Linux

## Быстрый старт

Полная пошаговая инструкция с настройкой окружения — **[docs/00-setup-windows.md](docs/00-setup-windows.md)**.

Коротко, если окружение уже готово:

```powershell
npm install
Copy-Item .env.example .env      # вписать EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
# положить google-services.json в корень проекта (см. docs/01-firebase-google-sign-in.md)
npx expo prebuild --clean
npx expo run:android
```

Дальше для повседневной работы достаточно `npm start`.

## Команды

| Команда | Что делает |
| --- | --- |
| `npm start` | Metro + dev client (приложение уже собрано) |
| `npm run android` | Собрать нативный проект и запустить на устройстве/эмуляторе |
| `npm run prebuild` | Пересоздать `android/` из `app.json` (после смены плагинов) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (конфиг Expo) |
| `npm run doctor` | Проверка конфигурации проекта |
| `npm run emulators` | Локальные эмуляторы Firebase Auth + Firestore |

## Структура

```
src/
  app/                     # маршруты Expo Router (файл = экран)
    _layout.tsx            # провайдеры + защита групп маршрутов
    (auth)/sign-in.tsx     # экран входа
    (app)/index.tsx        # главный экран
  components/              # переиспользуемые UI-примитивы
  features/
    auth/                  # вход через Google
    user/                  # документ users/{uid}
  lib/                     # firebase, env, storage
  store/                   # Zustand-сторы
  theme/                   # палитра, отступы, радиусы
docs/                      # инструкции по настройке
firestore.rules            # правила безопасности
firebase.json              # конфиг эмуляторов Firebase
```

## Ограничения текущей проверки

Проект прошёл `tsc --noEmit`, ESLint, `expo-doctor` (21/21) и сборку JS-бандла
(`npx expo export --platform android`). **Нативная сборка и вход через Google
не проверялись** — для этого нужны JDK, Android SDK и реальный проект Firebase.
Порядок проверки описан в [docs/00-setup-windows.md](docs/00-setup-windows.md#шаг-11-проверка-что-всё-работает).

## Что дальше

1. Подтвердить работу входа на эмуляторе (критерии готовности — в docs/00).
2. Зафиксировать схему данных для подписок, расходов, лимитов и целей.
3. Следующий спринт: список подписок + локальные напоминания через `expo-notifications`.
