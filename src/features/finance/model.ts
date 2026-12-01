import { monthName } from '@/i18n/dates';
import type { Language } from '@/i18n/types';
import { addMonths, toIsoDate } from '@/lib/date';

export { addMonths, toIsoDate };

export type CategoryKind = 'expense' | 'income';

export type CategoryDraft = {
  name: string;
  icon: string;
  isCustom: boolean;
  presetKey: string | null;
};

export type Category = {
  id: string;
  name: string;
  icon: string;
  isCustom: boolean;
  presetKey: string | null;
  kind: CategoryKind;
  limit: number | null;
};

export type Goal = {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  deadline: string;
  currency: string;
};

export const DEFAULT_CATEGORIES: {
  name: string;
  icon: string;
  presetKey:
    | 'category.food'
    | 'category.transport'
    | 'category.entertainment'
    | 'category.housing'
    | 'category.health'
    | 'category.mobile'
    | 'category.clothes'
    | 'category.other';
}[] = [
  { name: 'Еда', icon: '🍽', presetKey: 'category.food' },
  { name: 'Транспорт', icon: '🚌', presetKey: 'category.transport' },
  { name: 'Развлечения', icon: '🎬', presetKey: 'category.entertainment' },
  { name: 'Жильё', icon: '🏠', presetKey: 'category.housing' },
  { name: 'Здоровье', icon: '💊', presetKey: 'category.health' },
  { name: 'Связь', icon: '📱', presetKey: 'category.mobile' },
  { name: 'Одежда', icon: '👕', presetKey: 'category.clothes' },
  { name: 'Прочее', icon: '📦', presetKey: 'category.other' },
];

export function formatIsoDate(iso: string, language: Language = 'ru'): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day || month < 1 || month > 12) return iso;
  return `${day} ${monthName(language, month - 1, 'withDay')} ${year}`;
}
