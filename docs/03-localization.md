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

Ключи главного экрана уже добавлены (`home.*`, 41 ключ) — осталось заменить
литералы в `src/app/(app)/index.tsx`.

Дальше по порядку:

1. `src/app/(app)/analytics.tsx` — ключи нужны новые (блоки отчётов);
2. `src/app/(app)/subscriptions.tsx` + `features/subscriptions/components/*`
   (`add-subscription-sheet`, `details-sheet`, `summary-card`, `tip-card`,
   `category-filter`);
3. `src/app/(app)/balance.tsx` + `features/balance/components/*`;
4. `src/app/(app)/goals.tsx` + `features/goals/components/goal-sheet.tsx`;
5. `src/app/(app)/categories.tsx` + `features/categories/components/category-sheet.tsx`;
6. `edit-expense.tsx`, `edit-income.tsx` (используют `MoneyEntryForm` —
   она уже переведена, нужны только заголовки);
7. `components/action-dialog.tsx`, `components/calendar-sheet.tsx`,
   `features/home/components/free-money-sheet.tsx`,
   `features/balance/components/money-sheet.tsx`;
8. логика, порождающая подписи: `features/subscriptions/logic.ts`
   (`CATEGORY_LABELS`, `SORT_OPTIONS`, тексты советов),
   `features/balance/logic.ts`, `features/money/logic.ts`.

## Как добавить третий язык

1. Добавить код в `LANGUAGES` (`src/i18n/types.ts`).
2. Создать `src/i18n/<код>.ts` с `Record<TranslationKey, string>` —
   компилятор перечислит все недостающие ключи.
3. Добавить словарь в `DICTIONARIES` (`src/i18n/index.ts`).
4. Добавить формы в `PLURALS` и `MONTHS`/`WEEKDAYS`.

Переключатель появится в профиле автоматически — он строится из `LANGUAGES`.
