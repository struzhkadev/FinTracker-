/**
 * Тема оформления. Пока — только палитра и отступы; когда появится дизайн,
 * значения меняются здесь, а не в экранах.
 */
import { useColorScheme } from 'react-native';

import { usePreferencesStore } from '@/store/preferences-store';

export type Theme = {
  background: string;
  surface: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  danger: string;
  success: string;
};

const light: Theme = {
  background: '#FFFFFF',
  surface: '#F4F6FA',
  border: '#E2E8F0',
  text: '#0F172A',
  textMuted: '#64748B',
  primary: '#2563EB',
  onPrimary: '#FFFFFF',
  danger: '#DC2626',
  success: '#16A34A',
};

const dark: Theme = {
  background: '#0B1120',
  surface: '#151E31',
  border: '#243044',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  primary: '#3B82F6',
  onPrimary: '#FFFFFF',
  danger: '#F87171',
  success: '#4ADE80',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
} as const;

export function useTheme(): Theme {
  const systemScheme = useColorScheme();
  const preference = usePreferencesStore((state) => state.colorScheme);
  const scheme = preference === 'system' ? (systemScheme ?? 'light') : preference;
  return scheme === 'dark' ? dark : light;
}
