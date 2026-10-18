/**
 * Языки приложения.
 *
 * Список языков — единственный источник правды: по нему строится и выбор
 * в настройках, и типы словарей. Новый язык добавляется здесь, затем
 * заводится файл словаря с тем же набором ключей.
 */
export type Language = 'ru' | 'en';

export const LANGUAGES: readonly { code: Language; label: string }[] = [
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
];

export const DEFAULT_LANGUAGE: Language = 'ru';

/** Порядок языков для переключателя: русский первым. */
export function isLanguage(value: unknown): value is Language {
  return value === 'ru' || value === 'en';
}
