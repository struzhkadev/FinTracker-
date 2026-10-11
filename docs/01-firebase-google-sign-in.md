# Firebase и вход через Google: полная настройка

Здесь только то, что делается в веб-интерфейсах Firebase и Google Cloud.
Результат: в корне проекта лежит `google-services.json`, а в `.env` — `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.

Предполагается, что отпечаток SHA-1 вы уже получили
(см. [00-setup-windows.md, шаг 8](00-setup-windows.md#шаг-8-firebase-и-вход-через-google)).

---

## 1. Создание проекта Firebase

1. Откройте <https://console.firebase.google.com/> → **Create a project** (или «Добавить проект»).
2. Имя проекта — любое, например `fintracker`. Google Analytics можно отключить: для текущего
   спринта он не нужен, а позже подключите Crashlytics/Analytics отдельно.
3. Дождитесь создания проекта и перейдите в него.

---

## 2. Добавление Android-приложения

1. На главной странице проекта нажмите иконку **Android**.
2. **Android package name** — ровно `com.fintracker.app`
   (значение из `app.json` → `expo.android.package`; если вы его меняли — укажите своё).
3. Nickname — любой, например `fintracker-android`.
4. **Debug signing certificate SHA-1** — вставьте SHA1 из вывода `keytool -list -v` (шаг 8).
   На этом шаге его можно пропустить и добавить позже, но тогда вход через Google не заработает.
5. **Register app** → **Download google-services.json**.
6. Положите файл в корень проекта: `D:\fintracker\google-services.json`
   (рядом с `package.json`, **не** в `android/` — папка генерируется заново).

> Файл добавлен в `.gitignore`. В репозиторий он не попадёт: у каждого разработчика
> может быть свой проект Firebase. Для сборки в CI/EAS настройте передачу файла
> отдельно (секрет в GitHub Actions или EAS file secret).

### Добавление отпечатков в уже созданное приложение

**Project settings** (шестерёнка) → вкладка **General** → раздел **Your apps** → ваше
Android-приложение → **Add fingerprint**. После добавления отпечатка **скачайте
`google-services.json` заново и замените старый** — иначе Firebase не увидит новый отпечаток.

Отпечатки нужны для всех вариантов подписи:

| Подпись | Как получить SHA-1 |
| --- | --- |
| Debug (локальная разработка) | `keytool -list -v -keystore android\app\debug.keystore -alias androiddebugkey -storepass android` |
| Release (локальная или EAS) | `cd android; .\gradlew signingReport` либо `eas credentials` |
| Google Play (Play App Signing) | Play Console → **Test and release** → **App integrity** → **App signing key certificate** |

> Отладочная сборка подписывается файлом `android/app/debug.keystore` (его создаёт
> `npx expo prebuild`), а **не** `%USERPROFILE%\.android\debug.keystore`. У стандартного
> шаблонного keystore SHA-1 всегда один и тот же —
> `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` — поэтому его можно
> вписать в Firebase сразу, не дожидаясь первой сборки.

---

## 3. Включение входа через Google

1. Firebase Console → **Build** → **Authentication** → **Get started**.
2. Вкладка **Sign-in method** → **Google** → переключатель **Enable**.
3. **Project public-facing name** — название приложения (увидит пользователь).
4. **Project support email** — ваша почта.
5. **Save**.

Firebase создаёт OAuth-клиент автоматически — вручную создавать три Client ID
(Web / Android / iOS) **не нужно**. Android-клиент появляется после добавления SHA-1,
iOS понадобится позже при выходе на iOS.

---

## 4. Web Client ID в `.env`

Нужен именно **Web**-клиент: он используется как `audience` для `idToken`.

1. Firebase Console → **Authentication** → **Sign-in method** → **Google** →
   раскройте блок **Web SDK configuration** и скопируйте **Web client ID**.
2. Либо Google Cloud Console → <https://console.cloud.google.com/apis/credentials> →
   в разделе **OAuth 2.0 Client IDs** найдите **Web client (auto created by Google Service)** →
   скопируйте **Client ID**.

Вставьте в `D:\fintracker\.env`:

```
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=1234567890-abcdefghijklmnop.apps.googleusercontent.com
```

Это идентификатор, а не секрет: он попадает в бандл приложения, и это нормально.
`Client secret` из этой же таблицы **не нужен** и в `.env` попадать не должен.

### Экран согласия OAuth (OAuth consent screen)

Если при входе появляется «Access blocked» или «This app is not verified»:

**Google Cloud Console** → **APIs & Services** → **OAuth consent screen**:

- **User type**: External (для теста достаточно, публикация не требуется до релиза);
- **App name**, **User support email**, **Developer contact information** — заполнить;
- в **Test users** добавьте Google-аккаунты, которыми будете тестировать,
  пока приложение в статусе Testing.

---

## 5. Firestore

1. Firebase Console → **Build** → **Firestore Database** → **Create database**.
2. Режим — **Production mode** (правила мы зададим сами).
3. Локация — например `europe-west3` (Франкфурт) или `europe-central2` (Варшава).
   **Локацию нельзя изменить после создания** — выберите осознанно.
4. После создания перейдите на вкладку **Rules** и опубликуйте правила из `firestore.rules`
   (см. раздел ниже).

Firestore даёт офлайн-кэш «из коробки»: нативный SDK сам хранит данные на устройстве,
отдаёт их без сети и синхронизирует изменения при появлении соединения. Дополнительный
код для этого не нужен.

### Публикация правил

```powershell
npm install -g firebase-tools
firebase login
cd D:\fintracker
firebase use --add         # выбрать проект, алиас: default
firebase deploy --only firestore:rules
```

Правило из [firestore.rules](../firestore.rules) разрешает пользователю читать и
изменять **только свой** документ `users/{uid}`; всё остальное запрещено.
Такую же проверку полезно повторять вручную: попробуйте из приложения обратиться к
чужому `uid` — должно прийти `permission-denied`.

---

## 6. Лимиты бесплатного тарифа (Spark)

| Продукт | Бесплатно |
| --- | --- |
| Authentication (Google) | Без ограничений по числу входов |
| Firestore | 50 000 чтений, 20 000 записей, 1 GiB хранилища **в сутки** |
| Crashlytics / Analytics | Бесплатно, без лимитов событий |

Суточная квота Firestore обнуляется по тихоокеанскому времени. Если её превысить,
доступ к базе пропадёт до конца суток — для MVP запас огромный, но за динамикой стоит следить.

Для защиты от случайных трат задайте бюджет и оповещение в Google Cloud:
**Billing** → **Budgets & alerts**.

---

## 7. Чек-лист

- [ ] Проект Firebase создан
- [ ] Android-приложение добавлено с package `com.fintracker.app`
- [ ] SHA-1 отладочной подписи добавлен в **Project settings → Your apps**
- [ ] `google-services.json` скачан **после** добавления SHA-1 и лежит в корне проекта
- [ ] В `Authentication → Sign-in method` включён провайдер **Google**
- [ ] Web Client ID скопирован в `.env` → `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
- [ ] Firestore Database создана, правила из `firestore.rules` опубликованы
- [ ] Экран согласия OAuth заполнен (если используется External / Testing)

После этого можно выполнять шаг 9 из [00-setup-windows.md](00-setup-windows.md#шаг-9-первая-сборка).
