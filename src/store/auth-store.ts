/**
 * Состояние сессии. Источник истины — Firebase Auth; Zustand хранит только
 * последнее полученное значение, чтобы компоненты не подписывались на SDK напрямую.
 */
import type { User } from '@react-native-firebase/auth';
import { create } from 'zustand';

/**
 * `unverified` — пользователь вошёл по email/паролю, но ещё не перешёл
 * по ссылке из письма. Внешние провайдеры (Google) считаются подтверждёнными:
 * иначе пользователь застрял бы на экране верификации без возможности выйти.
 */
export type AuthStatus = 'loading' | 'anonymous' | 'unverified' | 'authenticated';

export function resolveAuthStatus(user: User | null): AuthStatus {
  if (!user) return 'anonymous';
  if (user.emailVerified) return 'authenticated';

  // После reload() объект приходит прямо из нативного слоя: подстраховываемся
  // от отсутствующего providerData — лучше пропустить пользователя, чем запереть
  // его на экране верификации без письма.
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
  setSession: (user) =>
    set({
      user,
      status: resolveAuthStatus(user),
    }),
}));
