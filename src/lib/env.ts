/**
 * Единая точка чтения переменных окружения.
 *
 * Значения приходят из файла `.env` (см. `.env.example`). Всё, что начинается с
 * `EXPO_PUBLIC_`, подставляется в бандл во время сборки — поэтому здесь допустимы
 * только публичные значения (client id, флаги, адреса).
 */

const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
const USE_FIREBASE_EMULATOR = process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATOR === '1';
const FIREBASE_EMULATOR_HOST = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST ?? '10.0.2.2';

export const env = {
  googleWebClientId: GOOGLE_WEB_CLIENT_ID,
  useFirebaseEmulator: USE_FIREBASE_EMULATOR,
  firebaseEmulatorHost: FIREBASE_EMULATOR_HOST,
} as const;

/** Понятное сообщение вместо загадочной ошибки Google Sign-In. */
export function assertGoogleWebClientId(): void {
  if (!env.googleWebClientId) {
    throw new Error(
      'Не задан EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID.\n' +
        'Скопируйте .env.example → .env и вставьте Web Client ID из Google Cloud Console, ' +
        'затем перезапустите `npx expo start` (переменные читаются при старте бандлера).',
    );
  }
}
