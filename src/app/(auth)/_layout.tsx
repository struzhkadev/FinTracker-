import { Stack } from 'expo-router';

/**
 * Группа экранов для неавторизованного пользователя.
 *
 * Фон у каждого экрана свой (тот же градиент страницы): так при переходе
 * «Вход → Регистрация» новый экран закрывает предыдущий целиком и не видно
 * «окна» входа за ним. Переход — быстрый сдвиг, без задержки.
 */
export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        animationDuration: 180,
        contentStyle: { backgroundColor: 'transparent' },
      }}
    />
  );
}
