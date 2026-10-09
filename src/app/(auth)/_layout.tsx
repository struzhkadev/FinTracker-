import { Stack } from 'expo-router';

/** Группа экранов для неавторизованного пользователя. */
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
