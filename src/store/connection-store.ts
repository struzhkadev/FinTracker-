import { create } from 'zustand';

type ConnectionState = {
  offline: boolean;
  setOffline: (offline: boolean) => void;
};

export const useConnectionStore = create<ConnectionState>((set) => ({
  offline: false,
  setOffline: (offline) => set({ offline }),
}));
