// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      'dist/*',
      'android/*',
      'ios/*',
      '.expo/*',
      '.git/*',
      'node_modules/*',
      // временные каталоги, которые создаёт `expo export`
      '.expo-export-check/*',
    ],
  },
]);
