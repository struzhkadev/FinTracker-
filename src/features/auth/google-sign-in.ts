import {
  GoogleAuthProvider,
  signInWithCredential,
  type User,
} from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import { auth } from '@/lib/firebase';
import { assertGoogleWebClientId, env } from '@/lib/env';
import { translateNow } from '@/i18n';

let configured = false;

export function configureGoogleSignIn(): void {
  if (configured || !env.googleWebClientId) return;
  // Requires the Web Client ID (not Android Client ID) so Firebase accepts the idToken audience.
  GoogleSignin.configure({
    webClientId: env.googleWebClientId,
    offlineAccess: false,
  });
  configured = true;
}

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
    if (__DEV__) {
      console.warn(
        '[signInWithGoogle] Google did not return an idToken. Check EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID and SHA-1 in Firebase Console.',
      );
    }
    throw new Error(translateNow('errors.googleSignInFailed'));
  }

  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
  return result.user;
}
