export const design = {
  page: '#CFDFFA',
  card: '#2E4C8C',
  tile: '#EBF1FC',
  surface: '#FFFFFF',
  border: '#D9E5F8',
  ink: '#111418',
  muted: '#828B9B',
  red: '#EA4E40',
  green: '#34B86B',
  black: '#0B0B0B',
  redSoft: '#FDE8E6',
  greenSoft: '#E3F6EC',
  neutralSoft: '#EDEFF3',
  backdrop: 'rgba(15, 23, 42, 0.45)',
  sheet: '#F5F8FE',
  navyMuted: '#7E93C4',
  accent: '#2563EB',
  accentSoft: '#DCE9FB',
  accentSofter: '#EFF5FE',
  warning: '#F8AA56',
  warningSoft: '#FEF3C7',
  violet: '#7C3AED',
  violetSoft: '#EDE9FE',
  stripeIdle: '#9AA6BD',
  onCardMuted: 'rgba(255, 255, 255, 0.82)',
  onCardFaint: 'rgba(255, 255, 255, 0.28)',
  shadow: '#0F172A',
  textMuted: '#64748B',
  borderSubtle: '#E2E8F0',
  inputBorder: '#C6D2E6',
  trackOff: '#D7DEEC',
  ringTrack: '#DCE9FB',
  ringFill: '#EBF2FD',
  tileBlue: '#DCE7FB',
  tileAmber: '#FBC98F',
  iconAmber: '#EFA14B',
  tilePurple: '#E5D9FB',
  iconPurple: '#BA73C4',
  tileRed: '#FADAD8',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 20,
  card: 16,
  button: 12,
  chip: 999,
  badge: 8,
  icon: 14,
} as const;

export const cardShadow = {
  shadowColor: design.card,
  shadowOpacity: 0.1,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
} as const;

export const chipShadow = {
  shadowColor: design.card,
  shadowOpacity: 0.12,
  shadowRadius: 9,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;

export const softShadow = {
  shadowColor: design.shadow,
  shadowOpacity: 0.06,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
} as const;
