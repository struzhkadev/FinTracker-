// Global store lets (app)/_layout surface Firestore rejections that arrive after the originating screen unmounts.
import { create } from 'zustand';

import { translateNow } from '@/i18n';

type SyncErrorState = {
  title: string;
  message: string | null;
  report: (message: string, title?: string) => void;
  dismiss: () => void;
};

export const useSyncErrorStore = create<SyncErrorState>((set) => ({
  title: '',
  message: null,
  report: (message, title) =>
    set({ message, title: title ?? translateNow('errors.unsavedTitle') }),
  dismiss: () => set({ message: null }),
}));

export function reportSyncError(message: string, title?: string): void {
  useSyncErrorStore.getState().report(message, title);
}
