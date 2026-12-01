import { useCallback, useMemo } from 'react';

import { usePreferencesStore } from '@/store/preferences-store';

import { en } from './en';
import { ru, type TranslationKey } from './ru';
import type { Language } from './types';

const DICTIONARIES: Record<Language, Record<TranslationKey, string>> = { ru, en };

export type TranslateParams = Record<string, string | number>;

export function translate(
  language: Language,
  key: TranslationKey,
  params?: TranslateParams,
): string {
  const template = DICTIONARIES[language]?.[key] ?? ru[key] ?? key;
  if (!params) return template;

  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export function translateNow(key: TranslationKey, params?: TranslateParams): string {
  return translate(usePreferencesStore.getState().language, key, params);
}

function isTranslationKey(value: unknown): value is TranslationKey {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(ru, value);
}

// Translate built-in presets via presetKey; custom user labels (presetKey: null) stay verbatim.
export function presetLabel(
  presetKey: string | null | undefined,
  fallback: string,
  t: Translator['t'],
): string {
  return isTranslationKey(presetKey) ? t(presetKey) : fallback;
}

type Translator = {
  t: (key: TranslationKey, params?: TranslateParams) => string;
  language: Language;
  setLanguage: (value: Language) => void;
};

export function useTranslation(): Translator {
  const language = usePreferencesStore((state) => state.language);
  const setLanguage = usePreferencesStore((state) => state.setLanguage);

  const t = useCallback(
    (key: TranslationKey, params?: TranslateParams) => translate(language, key, params),
    [language],
  );

  return useMemo(() => ({ t, language, setLanguage }), [t, language, setLanguage]);
}

export type { Language } from './types';
export type { TranslationKey } from './ru';
