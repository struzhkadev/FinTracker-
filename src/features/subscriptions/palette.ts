/**
 * Палитра экрана «Подписки» из утверждённого референса.
 *
 * Значения заданы константами, а не берутся из `useTheme`: макет только светлый,
 * тёмная тема в него не входит. Когда дизайн-система расширится, эти токены
 * логично перенести в `src/theme` и добавить тёмные значения.
 */
export const palette = {
  /** Фон экрана. */
  background: '#F5F8FD',
  /** Фон карточек. */
  card: '#FFFFFF',
  /** Основной текст. */
  text: '#1E293B',
  /** Второстепенный текст: категории, даты, подписи. */
  textMuted: '#64748B',
  /** Акцент: активные элементы, суммы, ссылки. */
  accent: '#2563EB',
  /** Мягкие подложки акцента: блок сводки, блок совета, мелкие плашки. */
  accentSoft: '#DCE9FB',
  accentSofter: '#EFF5FE',
  /** Полупрозрачные слои поверх акцента. */
  onAccentMuted: 'rgba(255, 255, 255, 0.82)',
  onAccentFaint: 'rgba(255, 255, 255, 0.28)',
  /** Статусы: полоски, прогресс, кнопки. */
  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#F59E0B',
  danger: '#DC2626',
  /** Метка пробного периода и прочие акценты. */
  trial: '#7C3AED',
  trialSoft: '#EDE9FE',
  /** Границы и нейтральные подложки. */
  border: '#E2E8F0',
  neutralSoft: '#F1F5F9',
  /** Цвет мягкой тени. */
  shadow: '#0F172A',
} as const;

/** Радиусы из референса: карточки 16, кнопки 12. */
export const radii = {
  card: 16,
  button: 12,
  chip: 999,
  badge: 8,
  icon: 14,
} as const;

/**
 * Мягкая размытая тень. На Android `shadow*` не работает, поэтому там же
 * задаём `elevation`: без него карточки сливаются с фоном.
 */
export const softShadow = {
  shadowColor: palette.shadow,
  shadowOpacity: 0.06,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
} as const;
