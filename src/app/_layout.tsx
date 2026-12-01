import { onAuthStateChanged, onIdTokenChanged } from '@react-native-firebase/auth';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { configureGoogleSignIn } from '@/features/auth/google-sign-in';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/store/auth-store';
import { useAppFonts } from '@/theme/fonts';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const status = useAuthStore((state) => state.status);
  const setSession = useAuthStore((state) => state.setSession);
  const fontsLoaded = useAppFonts();

  useEffect(() => {
    configureGoogleSignIn();
    // Subscribe to both listeners: reload() and getIdToken(true) only trigger onIdTokenChanged.
    const unsubscribeAuth = onAuthStateChanged(auth, setSession);
    const unsubscribeToken = onIdTokenChanged(auth, setSession);
    return () => {
      unsubscribeAuth();
      unsubscribeToken();
    };
  }, [setSession]);

  useEffect(() => {
    if (status !== 'loading') return;

    // Fallback timeout prevents an infinite splash if Firebase auth listener stalls.
    const timer = setTimeout(() => {
      setSession(auth.currentUser);
    }, 8000);

    return () => clearTimeout(timer);
  }, [status, setSession]);

  useEffect(() => {
    if (status !== 'loading' && fontsLoaded) {
      void SplashScreen.hideAsync();
    }
  }, [status, fontsLoaded]);

  if (status === 'loading' || !fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            animationDuration: 160,
          }}>
          <Stack.Protected guard={status === 'authenticated'}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>

          <Stack.Protected guard={status === 'unverified'}>
            <Stack.Screen name="verify-email" />
          </Stack.Protected>

          <Stack.Protected guard={status === 'anonymous'}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
