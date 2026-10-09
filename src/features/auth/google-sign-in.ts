/**
 * Вход через Google.
 *
 * Схема: нативный Google-пикер → idToken → обмен на сессию Firebase.
 * Проверку токена и создание сессии делает Firebase, поэтому доверять
 * данным из приложения напрямую нельзя — источник истины всегда Firebase Auth.
 */
import {
  GoogleAuthProvider,
  signInWithCredential,
  signOut as firebaseSignOut,
  type User,
} from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import { auth } from '@/lib/firebase';
import { assertGoogleWebClientId, env } from '@/lib/env';

let configured = false;

/**
 * Вызывается один раз при старте приложения (см. src/app/_layout.tsx).
 * Если Web Client ID ещё не задан, конфигурация пропускается — экран входа
 * покажет подсказку, а не упадёт с невнятной ошибкой.
 */
export function configureGoogleSignIn(): void {
  if (configured || !env.googleWebClientId) return;
  GoogleSignin.configure({
    // Именно Web Client ID, а не Android: он используется как audience для idToken.
    webClientId: env.googleWebClientId,
    offlineAccess: false,
  });
  configured = true;
}

/**
 * Открывает системный выбор Google-аккаунта и создаёт сессию Firebase.
 * Возвращает `null`, если пользователь закрыл окно выбора.
 */
export async function signInWithGoogle(): Promise<User | null> {
  assertGoogleWebClientId();
  configureGoogleSignIn();

  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

  const response = await GoogleSignin.signIn();
  if (response.type !== 'success') {
    return null;
  }

  const idToken = response.data.idToken;
  if (!idToken) {
    throw new Error(
      'Google не вернул idToken. Проверьте, что EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID — это ' +
        'именно Web Client ID, и что SHA-1 отладочного ключа добавлен в Firebase Console ' +
        '(Project settings → Your apps), после чего google-services.json скачан заново.',
    );
  }

  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
  return result.user;
}

/** Выход из Firebase Auth и из Google-аккаунта на устройстве. */
export async function signOut(): Promise<void> {
  try {
    await GoogleSignin.signOut();
  } catch {
    // Пользователь мог уже отозвать доступ — это не повод не разлогинивать.
  }
  await firebaseSignOut(auth);
}
