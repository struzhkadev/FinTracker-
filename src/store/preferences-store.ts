/**
 * Пользовательские настройки. Лежат в MMKV, поэтому доступны мгновенно,
 * синхронно и без интернета.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Language } from '@/i18n/types';
import { DEFAULT_LANGUAGE } from '@/i18n/types';
import { zustandStorage } from '@/lib/storage';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

type PreferencesState = {
  colorScheme: ColorSchemePreference;
  /** Язык интерфейса. Меняется в настройках профиля. */
  language: Language;
  setColorScheme: (value: ColorSchemePreference) => void;
  setLanguage: (value: Language) => void;
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      colorScheme: 'system',
      language: DEFAULT_LANGUAGE,
      setColorScheme: (colorScheme) => set({ colorScheme }),
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'preferences',
      storage: createJSONStorage(() => zustandStorage),
      // Версия не менялась: у уже установленных приложений в сохранённом
      // состоянии нет `language`, и zustand подставит значение по умолчанию
      // из начального состояния — миграция не нужна.
      version: 1,
    },
  ),
);
