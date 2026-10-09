/**
 * Быстрое синхронное key-value хранилище на MMKV.
 *
 * Здесь живут только настройки и UI-состояние (тема, флаги онбординга).
 * Финансовые данные — в Firestore: у нативного SDK включено офлайн-хранилище,
 * поэтому дублировать их в MMKV не нужно.
 */
import { createMMKV } from 'react-native-mmkv';

import type { StateStorage } from 'zustand/middleware';

export const mmkv = createMMKV({ id: 'fintracker' });

/** Адаптер MMKV для `persist` из Zustand. */
export const zustandStorage: StateStorage = {
  setItem: (name, value) => {
    mmkv.set(name, value);
  },
  getItem: (name) => mmkv.getString(name) ?? null,
  removeItem: (name) => {
    mmkv.remove(name);
  },
};
