import { create } from 'zustand';

type ToastState = {
  message: string | null;
  seq: number;
  show: (message: string) => void;
  hide: () => void;
};

export const useToastStore = create<ToastState>((set, get) => ({
  message: null,
  seq: 0,
  show: (message) => set({ message, seq: get().seq + 1 }),
  hide: () => set({ message: null }),
}));

export function showToast(message: string): void {
  useToastStore.getState().show(message);
}
