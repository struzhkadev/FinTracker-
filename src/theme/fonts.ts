/**
 * Шрифты приложения.
 *
 * Rubik подключается через `expo-font` из пакета `@expo-google-fonts/rubik`:
 * файлы шрифта лежат в JS-бандле, поэтому нативная пересборка не нужна.
 *
 * Начертания названы по назначению, а не по весу: экранам проще просить
 * `fonts.bold`, чем помнить имя семейства из пакета.
 */
import {
  Rubik_400Regular,
  Rubik_500Medium,
  Rubik_600SemiBold,
  Rubik_700Bold,
} from '@expo-google-fonts/rubik';
import { useFonts } from 'expo-font';

export const fonts = {
  regular: 'Rubik_400Regular',
  medium: 'Rubik_500Medium',
  semibold: 'Rubik_600SemiBold',
  bold: 'Rubik_700Bold',
} as const;

/**
 * Загружает начертания Rubik.
 *
 * Шрифт иконок Feather грузится отдельно, самим `@expo/vector-icons`: добавлять
 * его сюда через `useFonts` нельзя — на этом билде приложение падает.
 */
export function useAppFonts(): boolean {
  const [loaded] = useFonts({
    Rubik_400Regular,
    Rubik_500Medium,
    Rubik_600SemiBold,
    Rubik_700Bold,
  });

  return loaded;
}
