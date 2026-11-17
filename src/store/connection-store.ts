import { create } from 'zustand';

/**
 * Связь с Firestore.
 *
 * `offline` — данные пришли из локального кэша, то есть сервер сейчас
 * недоступен. Флаг один на всё приложение: подписка профиля в `(app)/_layout`
 * выставляет его, а списки показывают рядом с записями часы — так человек
 * понимает, что видит копию, а не свежие данные.
 */
type ConnectionState = {
  offline: boolean;
  setOffline: (offline: boolean) => void;
};

export const useConnectionStore = create<ConnectionState>((set) => ({
  offline: false,
  setOffline: (offline) => set({ offline }),
}));
