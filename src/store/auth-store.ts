import type { User } from '@react-native-firebase/auth';
import { create } from 'zustand';

import { useConnectionStore } from '@/store/connection-store';
import { useSyncErrorStore } from '@/store/sync-error-store';
import { useToastStore } from '@/store/toast-store';

export type AuthStatus = 'loading' | 'anonymous' | 'unverified' | 'authenticated';

// Only email/password accounts require verification; default to authenticated if providerData is missing after reload().
function resolveAuthStatus(user: User | null): AuthStatus {
  if (!user) return 'anonymous';
  if (user.emailVerified) return 'authenticated';

  const providerData = user.providerData ?? [];
  const signedInWithPassword = providerData.some(
    (provider) => provider.providerId === 'password',
  );
  return signedInWithPassword ? 'unverified' : 'authenticated';
}

type AuthState = {
  status: AuthStatus;
  user: User | null;
  setSession: (user: User | null) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  user: null,
  setSession: (user) => {
    if (!user) {
      useConnectionStore.getState().setOffline(false);
      useSyncErrorStore.getState().dismiss();
      useToastStore.getState().hide();
    }
    set({
      user,
      status: resolveAuthStatus(user),
    });
  },
}));
