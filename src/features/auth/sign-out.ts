import { signOut as firebaseSignOut } from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import { auth } from '@/lib/firebase';

export async function signOut(): Promise<void> {
  // Ignore Google signOut errors so revoked access never blocks Firebase sign-out.
  try {
    await GoogleSignin.signOut();
  } catch {
  }
  await firebaseSignOut(auth);
}
