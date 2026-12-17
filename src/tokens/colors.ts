export const palette = {
  // Warm parchment light
  parchment: '#F8F5EF',
  parchmentDark: '#EEE8DE',
  inkBrown: '#29231F',
  inkMid: '#57483E',
  inkLight: '#8B6E5A',

  // Deep dark mode
  charcoal: '#191715',
  charcoalMid: '#282421',
  charcoalLight: '#3A3430',

  // Accents
  crimson: '#923830',
  crimsonDark: '#C04B40',
  crimsonDarkFg: '#F49C8C',
  gold: '#C9A84C',
  goldText: '#75612C',
  goldLight: '#E8C96A',

  // System
  white: '#FFFFFF',
  black: '#000000',
  danger: '#C0392B',
  success: '#2D6A4F',
  warning: '#E8C96A',

  // Overlays / borders
  borderLight: 'rgba(44,24,16,0.15)',
  borderDark: 'rgba(232,213,176,0.15)',
} as const;

export const light = {
  background: palette.parchment,
  backgroundSecondary: palette.parchmentDark,
  text: palette.inkBrown,
  textSecondary: palette.inkMid,
  textMuted: '#74543C',
  accent: palette.crimson,
  accentText: palette.white,
  // Text-safe variant of `accent`/`gold` — use for text and inline labels.
  // `accent`/`gold` themselves are for backgrounds, borders, and icons, where
  // WCAG's looser 3:1 non-text threshold applies instead of 4.5:1.
  accentFg: palette.crimson,
  gold: palette.gold,
  goldText: palette.goldText,
  border: palette.borderLight,
  card: palette.white,
  tabBar: palette.white,
  tabBarActive: palette.crimson,
  tabBarInactive: '#6F5848',
  danger: palette.danger,
  success: palette.success,
} as const;

export const dark = {
  background: palette.charcoal,
  backgroundSecondary: palette.charcoalMid,
  text: '#F5EEE3',
  textSecondary: '#D5C6B6',
  textMuted: '#BAAB9D',
  accent: palette.crimsonDark,
  accentText: palette.white,
  // Use the lighter accent for text on dark backgrounds.
  accentFg: palette.crimsonDarkFg,
  gold: palette.goldLight,
  goldText: palette.goldLight,
  border: palette.borderDark,
  card: palette.charcoalMid,
  tabBar: palette.charcoalMid,
  tabBarActive: palette.crimsonDarkFg,
  tabBarInactive: '#BAAB9D',
  danger: palette.crimsonDark,
  success: '#52B788',
} as const;

export type ColorScheme = {
  background: string;
  backgroundSecondary: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  accentFg: string;
  gold: string;
  goldText: string;
  border: string;
  card: string;
  tabBar: string;
  tabBarActive: string;
  tabBarInactive: string;
  danger: string;
  success: string;
};
