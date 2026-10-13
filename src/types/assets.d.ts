/**
 * Типы для локальных изображений.
 *
 * `expo/types` объявляет модули для стилей (`*.css`, `*.scss`), но не для
 * картинок, поэтому без этой декларации `import glyph from './x.png'`
 * не проходит проверку типов. Ассеты в проекте импортируются через алиас
 * `@/assets/*` (см. tsconfig.json).
 */
declare module '*.png' {
  import type { ImageSourcePropType } from 'react-native';

  const source: ImageSourcePropType;
  export default source;
}
