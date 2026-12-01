// Avoids Intl.PluralRules because some Hermes builds omit it.
import { isLanguage, type Language } from './types';

type PluralForms = {
  one: string;
  few?: string;
  many?: string;
  other: string;
};

export type PluralKey = 'days' | 'subscriptions';

const RU: Record<PluralKey, PluralForms> = {
  days: { one: '{count} день', few: '{count} дня', many: '{count} дней', other: '{count} дней' },
  subscriptions: {
    one: '{count} подписка',
    few: '{count} подписки',
    many: '{count} подписок',
    other: '{count} подписок',
  },
};

const EN: Record<PluralKey, PluralForms> = {
  days: { one: '{count} day', other: '{count} days' },
  subscriptions: { one: '{count} subscription', other: '{count} subscriptions' },
};

const PLURALS: Record<Language, Record<PluralKey, PluralForms>> = { ru: RU, en: EN };

function russianForm(count: number): keyof PluralForms {
  const absolute = Math.abs(count);
  if (!Number.isInteger(absolute)) return 'few';

  const lastTwo = absolute % 100;
  const last = absolute % 10;

  if (lastTwo >= 11 && lastTwo <= 14) return 'many';
  if (last === 1) return 'one';
  if (last >= 2 && last <= 4) return 'few';
  return 'many';
}

function selectedPluralForm(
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

export function formatPlural(
  key: PluralKey,
  count: number,
  language: Language,
): string {
  const safeLanguage: Language = isLanguage(language) ? language : 'ru';
  const safeCount = Number.isFinite(count) ? count : 0;
  const forms = PLURALS[safeLanguage][key];
  return selectedPluralForm(forms, safeCount, safeLanguage).replace('{count}', String(safeCount));
}
