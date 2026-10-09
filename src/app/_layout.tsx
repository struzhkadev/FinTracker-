import { onAuthStateChanged } from '@react-native-firebase/auth';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { configureGoogleSignIn } from '@/features/auth/google-sign-in';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/store/auth-store';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const status = useAuthStore((state) => state.status);
  const setSession = useAuthStore((state) => state.setSession);

  useEffect(() => {
    configureGoogleSignIn();
    // Firebase сам сообщает о восстановлении сессии после перезапуска приложения.
    return onAuthStateChanged(auth, setSession);
  }, [setSession]);

  useEffect(() => {
    if (status !== 'loading') {
      void SplashScreen.hideAsync();
    }
  }, [status]);

  // Пока Firebase восстанавливает сессию — держим splash screen, чтобы не мигал экран входа.
  if (status === 'loading') {
    return null;
  }

  const isAuthenticated = status === 'authenticated';

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerShown: false }}>
          {/* Stack.Protected: маршруты недоступной группы просто не существуют,
              поэтому «мигания» и ручных редиректов после входа/выхода не нужно. */}
          <Stack.Protected guard={isAuthenticated}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>
          <Stack.Protected guard={!isAuthenticated}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
