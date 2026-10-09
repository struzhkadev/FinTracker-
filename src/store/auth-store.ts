/**
 * Состояние сессии. Источник истины — Firebase Auth; Zustand хранит только
 * последнее полученное значение, чтобы компоненты не подписывались на SDK напрямую.
 */
import type { User } from '@react-native-firebase/auth';
import { create } from 'zustand';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

type AuthState = {
  status: AuthStatus;
  user: User | null;
  setSession: (user: User | null) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  user: null,
  setSession: (user) =>
    set({
      user,
      status: user ? 'authenticated' : 'anonymous',
    }),
}));
