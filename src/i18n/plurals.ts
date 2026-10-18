/**
 * Склонение числительных.
 *
 * Без `Intl.PluralRules`: он есть не во всех сборках Hermes, а правила для
 * русского и английского короткие и хорошо известны. Так подпись
 * «5 подписок» и «5 subscriptions» собирается одинаково предсказуемо.
 */
import type { Language } from './types';

export type PluralForms = {
  one: string;
  /** Только для русского: 2–4. */
  few?: string;
  /** Только для русского: 5 и больше. */
  many?: string;
  other: string;
};

/** Группы, для которых есть склонения. Ключи одинаковы во всех языках. */
export type PluralKey = 'days' | 'expenses' | 'subscriptions' | 'goals' | 'categories';

const RU: Record<PluralKey, PluralForms> = {
  days: { one: '{count} день', few: '{count} дня', many: '{count} дней', other: '{count} дней' },
  expenses: {
    one: '{count} трата',
    few: '{count} траты',
    many: '{count} трат',
    other: '{count} трат',
  },
  subscriptions: {
    one: '{count} подписка',
    few: '{count} подписки',
    many: '{count} подписок',
    other: '{count} подписок',
  },
  goals: { one: '{count} цель', few: '{count} цели', many: '{count} целей', other: '{count} целей' },
  categories: {
    one: '{count} категория',
    few: '{count} категории',
    many: '{count} категорий',
    other: '{count} категорий',
  },
};

const EN: Record<PluralKey, PluralForms> = {
  days: { one: '{count} day', other: '{count} days' },
  expenses: { one: '{count} expense', other: '{count} expenses' },
  subscriptions: { one: '{count} subscription', other: '{count} subscriptions' },
  goals: { one: '{count} goal', other: '{count} goals' },
  categories: { one: '{count} category', other: '{count} categories' },
};

export const PLURALS: Record<Language, Record<PluralKey, PluralForms>> = { ru: RU, en: EN };

/** Русская форма по числу: 1 день, 2 дня, 5 дней. */
function russianForm(count: number): keyof PluralForms {
  const absolute = Math.abs(count);
  const lastTwo = absolute % 100;
  const last = absolute % 10;

  if (lastTwo >= 11 && lastTwo <= 14) return 'many';
  if (last === 1) return 'one';
  if (last >= 2 && last <= 4) return 'few';
  return 'many';
}

export function selectedPluralForm(
  forms: PluralForms,
  count: number,
  language: Language,
): string {
  if (language === 'ru') {
    const form = russianForm(count);
    return forms[form] ?? forms.other;
  }

  return Math.abs(count) === 1 ? forms.one : forms.other;
}

/** Подставляет число в выбранную форму: «5 подписок». */
export function formatPlural(
  key: PluralKey,
  count: number,
  language: Language,
): string {
  const forms = PLURALS[language][key];
  return selectedPluralForm(forms, count, language).replace('{count}', String(count));
}
