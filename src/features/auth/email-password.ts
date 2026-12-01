import { getApp } from '@react-native-firebase/app';
import {
  createUserWithEmailAndPassword,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
  type ActionCodeSettings,
  type User,
} from '@react-native-firebase/auth';

import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/store/auth-store';

function actionCodeSettings(): ActionCodeSettings | undefined {
  const { projectId } = getApp().options;
  if (!projectId) return undefined;
  return {
    url: `https://${projectId}.firebaseapp.com`,
    handleCodeInApp: false,
  };
}

export type SignUpInput = {
  name: string;
  email: string;
  password: string;
};

export async function signUpWithEmail({ name, email, password }: SignUpInput): Promise<User> {
  const trimmedEmail = email.trim();
  const credential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
  const user = credential.user;

  const displayName = name.trim() || trimmedEmail.split('@')[0];
  await updateProfile(user, { displayName });
  await reload(user);
  const refreshed = auth.currentUser ?? user;
  useAuthStore.getState().setSession(refreshed);

  await sendEmailVerification(refreshed, actionCodeSettings());
  return refreshed;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

export async function resendVerificationEmail(): Promise<void> {
  const current = auth.currentUser;
  if (!current) {
    throw Object.assign(new Error('no-current-user'), { code: 'no-current-user' });
  }
  await sendEmailVerification(current, actionCodeSettings());
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim(), actionCodeSettings());
}

// RN Firebase reload() replaces the internal user instance; read auth.currentUser afterward or emailVerified stays stale.
export async function reloadUser(): Promise<User | null> {
  const current = auth.currentUser;
  if (!current) return null;

  await reload(current);
  return auth.currentUser;
}
