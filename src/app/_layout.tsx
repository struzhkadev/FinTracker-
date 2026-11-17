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
  // Шрифты грузим здесь, а не только в (app): иначе на холодном старте экран
  // входа успевал отрисоваться системным шрифтом и «перепрыгивал» на Rubik.
  const fontsLoaded = useAppFonts();

  useEffect(() => {
    configureGoogleSignIn();
    // Firebase сам сообщает о восстановлении сессии после перезапуска приложения.
    const unsubscribeAuth = onAuthStateChanged(auth, setSession);
    // Отдельная подписка нужна потому, что перечитывание пользователя
    // (`reload`, `getIdToken(true)`) не вызывает onAuthStateChanged — только это событие.
    const unsubscribeToken = onIdTokenChanged(auth, setSession);
    return () => {
      unsubscribeAuth();
      unsubscribeToken();
    };
  }, [setSession]);

  // Если Firebase не ответил за 8 секунд, экран загрузки не должен висеть вечно:
  // пускаем с тем, что уже знает локальный auth (обычно это восстановленная сессия).
  useEffect(() => {
    if (status !== 'loading') return;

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

  // Пока Firebase восстанавливает сессию и грузятся шрифты — держим splash,
  // чтобы не мигал экран входа и не было скачка типографики.
  if (status === 'loading' || !fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="auto" />
        <Stack
          screenOptions={{
            headerShown: false,
            // Между группами (вход ↔ приложение) — короткое затухание: сдвиг
            // целого дерева экранов выглядел как «фриз» и мигание входа.
            animation: 'fade',
            animationDuration: 160,
          }}>
          {/* Stack.Protected: маршруты недоступной группы просто не существуют,
              поэтому «мигания» и ручных редиректов после входа/выхода не нужно. */}
          <Stack.Protected guard={status === 'authenticated'}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>

          {/* Вошёл по email, но письмо ещё не подтверждено — держим на этом экране. */}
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
