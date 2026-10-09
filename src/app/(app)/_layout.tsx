import { Stack } from 'expo-router';

/** Группа экранов для авторизованного пользователя. */
export default function AppLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
