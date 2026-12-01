import Constants from 'expo-constants';

import { translateNow } from '@/i18n';

const extraWebClientId =
  typeof Constants.expoConfig?.extra?.googleWebClientId === 'string'
    ? Constants.expoConfig.extra.googleWebClientId
    : '';

const GOOGLE_WEB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || extraWebClientId;
const USE_FIREBASE_EMULATOR = process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATOR === '1';
const FIREBASE_EMULATOR_HOST =
  process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST?.trim() || '10.0.2.2';

export const env = {
  googleWebClientId: GOOGLE_WEB_CLIENT_ID,
  useFirebaseEmulator: USE_FIREBASE_EMULATOR,
  firebaseEmulatorHost: FIREBASE_EMULATOR_HOST,
} as const;

export function assertGoogleWebClientId(): void {
  if (!env.googleWebClientId) {
    if (__DEV__) {
      console.warn(
        '[env] Missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID. Set it in .env or google-services.json and restart Expo.',
      );
    }
    throw Object.assign(new Error(translateNow('errors.googleSignInFailed')), {
      code: 'google-client-id-missing',
    });
  }
}
