/**
 * Точка входа локализации.
 *
 * `useTranslation()` — для компонентов: он подписан на язык в настройках,
 * поэтому смена языка сразу перерисовывает экран.
 * `translateNow()` — для кода вне React (сторы, репозитории, обработчики).
 */
import { useCallback } from 'react';

import { usePreferencesStore } from '@/store/preferences-store';

import { en } from './en';
import { formatPlural, type PluralKey } from './plurals';
import { ru, type TranslationKey } from './ru';
import type { Language } from './types';

const DICTIONARIES: Record<Language, Record<TranslationKey, string>> = { ru, en };

export type TranslateParams = Record<string, string | number>;

/**
 * Перевод по ключу с подстановкой `{name}`.
 *
 * Если перевода нет (например, язык добавили, а словарь ещё не догнали),
 * возвращается русская строка — приложение не должно показывать пустоту
 * или сырой ключ.
 */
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

/** Перевод вне React: берёт текущий язык из настроек. */
export function translateNow(key: TranslationKey, params?: TranslateParams): string {
  return translate(usePreferencesStore.getState().language, key, params);
}

/**
 * Проверка, что строка — известный ключ перевода.
 *
 * Нужна для данных из Firestore: в документе может лежать ключ пресета
 * (тогда переводим) или текст, введённый пользователем (тогда показываем
 * как есть и не пытаемся перевести).
 */
export function isTranslationKey(value: unknown): value is TranslationKey {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(ru, value);
}

/**
 * Название пресета по ключу из документа.
 *
 * В базе у пресета лежит ключ (`category.food`, `income.salary`), у категории,
 * созданной пользователем, — null. Ключ переводим, свой текст показываем как
 * есть: он принадлежит пользователю, а не интерфейсу. `fallback` нужен старым
 * документам, где ключа ещё нет.
 */
export function presetLabel(
  presetKey: string | null | undefined,
  fallback: string,
  t: Translator['t'],
): string {
  return isTranslationKey(presetKey) ? t(presetKey) : fallback;
}

export function currentLanguage(): Language {
  return usePreferencesStore.getState().language;
}

export type Translator = {
  t: (key: TranslationKey, params?: TranslateParams) => string;
  /** «5 подписок» / «5 subscriptions». */
  plural: (key: PluralKey, count: number) => string;
  language: Language;
  /** Смена языка прямо из настроек: состояние уже привязано к переводу. */
  setLanguage: (value: Language) => void;
};

export function useTranslation(): Translator {
  const language = usePreferencesStore((state) => state.language);
  const setLanguage = usePreferencesStore((state) => state.setLanguage);

  const t = useCallback(
    (key: TranslationKey, params?: TranslateParams) => translate(language, key, params),
    [language],
  );

  const plural = useCallback(
    (key: PluralKey, count: number) => formatPlural(key, count, language),
    [language],
  );

  return { t, plural, language, setLanguage };
}

export { LANGUAGES, isLanguage, DEFAULT_LANGUAGE, type Language } from './types';
export type { PluralKey } from './plurals';
export type { TranslationKey } from './ru';
