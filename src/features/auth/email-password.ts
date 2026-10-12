/**
 * Вход по email и паролю, регистрация и подтверждение почты.
 *
 * Подтверждение — по ссылке из письма Firebase: пользователь открывает письмо
 * на телефоне, переходит по ссылке в браузере, а приложение узнаёт об этом
 * через `reload()` (см. src/app/verify-email.tsx). Вернуться в приложение
 * автоматически по ссылке нельзя: Firebase разрешает в качестве continue URL
 * только домены из списка authorized domains, а кастомные схемы не поддерживает.
 */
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

/**
 * Куда Firebase отправит пользователя после подтверждения почты.
 * Домен проекта (`<projectId>.firebaseapp.com`) уже в списке разрешённых.
 */
function actionCodeSettings(): ActionCodeSettings {
  const { projectId } = getApp().options;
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

/**
 * Создаёт аккаунт, записывает имя в профиль и сразу отправляет письмо
 * со ссылкой подтверждения.
 */
export async function signUpWithEmail({ name, email, password }: SignUpInput): Promise<User> {
  const trimmedEmail = email.trim();
  const credential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
  const user = credential.user;

  const displayName = name.trim() || trimmedEmail.split('@')[0];
  await updateProfile(user, { displayName });

  await sendEmailVerification(user, actionCodeSettings());
  return user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user, actionCodeSettings());
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim(), actionCodeSettings());
}

/**
 * Перечитывает пользователя с сервера. `emailVerified` не приходит сам:
 * после перехода по ссылке его нужно запросить, и `reload` обновляет
 * переданный объект User на месте.
 */
export async function reloadUser(user: User): Promise<User> {
  await reload(user);
  return user;
}
