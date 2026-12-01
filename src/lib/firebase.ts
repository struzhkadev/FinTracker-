// Uses native @react-native-firebase/* for mobile offline persistence (requires expo prebuild; incompatible with Expo Go).
import { getApp } from '@react-native-firebase/app';
import { connectAuthEmulator, getAuth } from '@react-native-firebase/auth';
import { connectFirestoreEmulator, getFirestore } from '@react-native-firebase/firestore';

import { env } from '@/lib/env';

const firebaseApp = getApp();
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);

const globalScope = globalThis as typeof globalThis & { __fintrackerEmulatorsConnected?: boolean };

if (__DEV__ && env.useFirebaseEmulator && !globalScope.__fintrackerEmulatorsConnected) {
  connectAuthEmulator(auth, `http://${env.firebaseEmulatorHost}:9099`);
  connectFirestoreEmulator(db, env.firebaseEmulatorHost, 8080);
  globalScope.__fintrackerEmulatorsConnected = true;
}
