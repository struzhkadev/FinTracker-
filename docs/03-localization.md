# Локализация: как перевести оставшиеся экраны

Инфраструктура готова и работает. Этот файл — инструкция для того, кто
продолжит перевод: всё, что нужно, чтобы очередной экран перевести
механически и не сломать типы.

## Как устроено

```
src/i18n/
  ru.ts        источник ключей; по нему строится тип TranslationKey
  en.ts        Record<TranslationKey, string> — забыть перевод нельзя:
               это ошибка компиляции, а не замечание на ревью
  index.ts     useTranslation(), translateNow(), isTranslationKey()
  plurals.ts   склонения ru (1 день / 2 дня / 5 дней) и en (1 day / 5 days)
  dates.ts     месяцы (три падежа для ru, одна форма для en), дни недели
  types.ts     Language = 'ru' | 'en'
```

Язык хранится в `usePreferencesStore` (MMKV) и меняется в
**Профиль → Настройки → Язык приложения**. `useTranslation()` подписан на
это состояние, поэтому смена языка сразу перерисовывает экран.

## Паттерн для экрана

```tsx
import { useTranslation } from '@/i18n';

export default function Screen() {
  const { t, language } = useTranslation();

  return <Text>{t('home.greeting', { name: firstName })}</Text>;
}
```

- `t('ключ')` — обычная строка;
- `t('ключ', { name })` — подстановка `{name}`;
- `plural('days', 5)` — «5 дней» / «5 days»;
- `formatMoney(value, currency, language)` — суммы;
- `formatFullDate(date, language)` — даты (в `@/lib/format`).

`language` нужен только там, где есть форматирование сумм и дат. У всех
функций `@/lib/format` язык — необязательный последний аргумент, поэтому
ещё не переведённые экраны продолжают работать по-русски.

## Главное правило: интерфейс и данные — разное

Переводится только текст интерфейса. Названия, которые ввёл пользователь,
не переводятся никогда — это его данные.

Для пресетов (категории, валюты, источники дохода) в документе лежит
**ключ**, а подпись берётся из словаря:

| Данные | Как показывать |
|---|---|
| `category.presetKey` = `category.food` | `t(presetKey)` |
| `Category.presetKey` = `null` (своя категория) | `category.name` как есть |
| `users/{uid}.currency` = `BYN` | `findCurrency(code)?.nameKey` → `t(nameKey)` |
| `income.categoryKey` = `salary` | `t('income.salary')` |

У старых документов ключа нет — тогда показывается сохранённое название.
Миграция не нужна.

Проверку «ключ это или текст пользователя» делает `presetLabel(key, fallback, t)`
из `@/i18n` (внутри — `isTranslationKey`): ключ переводит, старый документ без
ключа показывает как есть. Он же нужен там, где ключ собирается из данных:
`operationTitle()` в `features/balance/logic.ts` берёт `income.salary` из
`categoryKey` и `presetKey` категории расхода — по `categoryId`.

Старые категории (созданные до появления `presetKey`) в английском интерфейсе
так и остаются на языке ввода — например «Жильё» в ленте операций. Данные
при этом верные, ключа просто нет. Лечится не переводом, а разовым бэкфиллом
`presetKey` по названию и иконке из `DEFAULT_CATEGORIES`: `updateCategory`
ключ не пишет, поэтому «пересохранить категорию» не поможет.

## Чек-лист перевода экрана

1. Найти русские литералы: `Select-String -Path <файл> -Pattern "[А-Яа-яЁё]"`
   (комментарии можно игнорировать — они для команды, не для пользователя).
2. Добавить ключи в `ru.ts` и в `en.ts` (компилятор сам скажет, если
   какой-то забыт). Группировать по экрану: `home.*`, `analytics.*`.
3. Заменить литералы на `t('…')`, подстановки — параметрами.
4. Даты и суммы — через `@/lib/format` с `language`.
5. Проверить: `npx tsc --noEmit`, `npx expo lint`, затем переключить язык
   в профиле и пройти экран.

## Что осталось перевести

Готово:

- главная — `src/app/(app)/index.tsx`, диалог «Что записать?»
  (`components/action-dialog.tsx`), расшифровка «Свободно сейчас»
  (`features/home/components/free-money-sheet.tsx`) и календарь выбора даты
  (`components/calendar-sheet.tsx`);
- аналитика — `src/app/(app)/analytics.tsx` целиком: крупные цифры, разбивки
  по категориям, динамика, сравнение месяцев, средний чек, календарь списаний
  и блок экспорта.

Вместе с экранами переведены подписи, которыми они пользуются:

- `cardLabels()` в `features/subscriptions/logic.ts` — нижняя строка карточки
  подписки (язык — необязательный последний аргумент, как в `@/lib/format`);
- `operationTitle()` в `features/balance/logic.ts` — названия операций
  по ключу пресета;
- `formatIsoDate(iso, language)` в `features/finance/model.ts` — срок цели;
- названия месяцев и подписи графика — в `@/i18n/dates`: `formatMonthTitle`,
  `formatMonthInSentence` («в октябре 2026» / «in October 2026»),
  `shortMonthLabels`. Локальные массивы месяцев убраны, `monthTitle()` из
  `features/analytics/logic.ts` тоже — экраны берут даты из `@/i18n/dates`;
- `monthlySeries()` и `compareMonths()` принимают `language`.

Функции, порождающие подписи, принимают `language` последним необязательным
аргументом. Экран, который их вызывает, передаёт язык из `useTranslation()`,
а ещё не переведённые экраны продолжают работать по-русски.

Названия категорий в отчётах («Расходы по категориям», «Средний чек»)
переводятся по `presetKey`, поэтому в `analytics.tsx` есть резолвер
`expenseCategoryLabel()`: он же подставляет `category.subscriptions` для
служебной категории списаний.

Отдельно про экспорт: CSV остаётся русским и не зависит от языка интерфейса —
разделитель `;`, десятичная запятая, русские заголовки. Так файл открывается в
Excel с русской локалью без мастера импорта; это выгрузка данных, а не экран
(см. `buildMonthCsv`).

Дальше по порядку:

1. `src/app/(app)/subscriptions.tsx` + `features/subscriptions/components/*`
   (`add-subscription-sheet`, `details-sheet`, `tip-card`, `category-filter`):
   `summary-card` и `cardLabels` уже переведены;
2. `src/app/(app)/balance.tsx` + `features/balance/components/*` — лента
   операций и шторки; `operationTitle` уже готов, месяц экран уже берёт из
   `@/i18n/dates`;
3. `src/app/(app)/goals.tsx` + `features/goals/components/goal-sheet.tsx`;
4. `src/app/(app)/categories.tsx` + `features/categories/components/category-sheet.tsx`;
5. `add-expense.tsx`, `add-income.tsx` и `edit-expense.tsx`, `edit-income.tsx`
   (используют `MoneyEntryForm` — она уже переведена, нужны заголовки и подписи
   полей). Важно: `MoneyEntryCategory` пока несёт только `name`, поэтому чипсы
   категорий остаются русскими. Передавать надо ещё и `presetKey`, показывать
   `presetLabel(...)`, а в `categoryName` по-прежнему писать `name` из документа —
   иначе в базе окажется название на языке ввода, и оно «застынет».
6. `components/confirm-dialog.tsx` (у него русские значения по умолчанию),
   `features/balance/components/money-sheet.tsx`;
7. логика, порождающая подписи: `features/subscriptions/logic.ts`
   (`CATEGORY_LABELS`, `SORT_OPTIONS`, тексты советов — `cardLabels` уже
   переведён).

## Как добавить третий язык

1. Добавить код в `LANGUAGES` (`src/i18n/types.ts`).
2. Создать `src/i18n/<код>.ts` с `Record<TranslationKey, string>` —
   компилятор перечислит все недостающие ключи.
3. Добавить словарь в `DICTIONARIES` (`src/i18n/index.ts`).
4. Добавить формы в `PLURALS` и `MONTHS`/`WEEKDAYS`.

Переключатель появится в профиле автоматически — он строится из `LANGUAGES`.
