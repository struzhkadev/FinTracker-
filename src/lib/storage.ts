import { createMMKV } from 'react-native-mmkv';

import type { StateStorage } from 'zustand/middleware';

export const mmkv = createMMKV({ id: 'fintracker' });

export const zustandStorage: StateStorage = {
  setItem: (name, value) => {
    mmkv.set(name, value);
  },
  getItem: (name) => mmkv.getString(name) ?? null,
  removeItem: (name) => {
    mmkv.remove(name);
  },
};
