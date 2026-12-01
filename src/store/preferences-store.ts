import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_LANGUAGE, isLanguage, type Language } from '@/i18n/types';
import { zustandStorage } from '@/lib/storage';

type PreferencesState = {
  language: Language;
  setLanguage: (value: Language) => void;
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      language: DEFAULT_LANGUAGE,
      setLanguage: (language) => set({ language: isLanguage(language) ? language : DEFAULT_LANGUAGE }),
    }),
    {
      name: 'preferences',
      storage: createJSONStorage(() => zustandStorage),
      // Keep version 1: Zustand shallow-merges initial state, defaulting missing language to DEFAULT_LANGUAGE.
      version: 1,
      onRehydrateStorage: () => (state) => {
        if (state && !isLanguage(state.language)) {
          state.setLanguage(DEFAULT_LANGUAGE);
        }
      },
    },
  ),
);
