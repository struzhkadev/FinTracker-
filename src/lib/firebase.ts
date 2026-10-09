/**
 * Инициализация Firebase.
 *
 * Используется React Native Firebase (`@react-native-firebase/*`) — нативная
 * реализация, а не JS SDK: только она даёт офлайн-персистентность Firestore на
 * мобильных платформах и стабильную авторизацию.
 *
 * Нативные модули подключаются через `npx expo prebuild` — в Expo Go этот код
 * работать не будет (см. docs/00-setup-windows.md).
 */
import { getApp } from '@react-native-firebase/app';
import { connectAuthEmulator, getAuth } from '@react-native-firebase/auth';
import { connectFirestoreEmulator, getFirestore } from '@react-native-firebase/firestore';

import { env } from '@/lib/env';

export const firebaseApp = getApp();
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);

/**
 * В разработке можно работать против локальных эмуляторов Firebase —
 * бесплатно и без риска испортить данные в облаке:
 *   npm run emulators
 */
if (__DEV__ && env.useFirebaseEmulator) {
  connectAuthEmulator(auth, `http://${env.firebaseEmulatorHost}:9099`);
  connectFirestoreEmulator(db, env.firebaseEmulatorHost, 8080);
}

/**
 * Офлайн-режим Firestore на Android/iOS включён по умолчанию: SDK сам держит
 * локальный кэш, отдаёт данные без сети и синхронизирует изменения при
 * появлении соединения. Дополнительных настроек для MVP не требуется.
 */
export const FIRESTORE_OFFLINE_ENABLED = true;
