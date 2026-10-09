/**
 * Пользовательские настройки. Лежат в MMKV, поэтому доступны мгновенно,
 * синхронно и без интернета.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

type PreferencesState = {
  colorScheme: ColorSchemePreference;
  setColorScheme: (value: ColorSchemePreference) => void;
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      colorScheme: 'system',
      setColorScheme: (colorScheme) => set({ colorScheme }),
    }),
    {
      name: 'preferences',
      storage: createJSONStorage(() => zustandStorage),
      version: 1,
    },
  ),
);
