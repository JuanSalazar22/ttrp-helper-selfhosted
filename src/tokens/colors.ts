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
  dangerText: '#A12F24',
  chaos: '#7231A4',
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
  dangerText: '#FFA595',
  chaos: '#DAB2FF',
  success: '#52B788',
} as const;

export const compactLight: ColorScheme = {
  ...light,
  background: '#F3F7F8',
  backgroundSecondary: '#E2EBEE',
  text: '#17232B',
  textSecondary: '#374E59',
  textMuted: '#475F69',
  accent: '#17675F',
  accentFg: '#125D56',
  gold: '#397B80',
  goldText: '#235F65',
  border: '#BCCDD2',
  tabBarActive: '#125D56',
  tabBarInactive: '#475F69',
};

export const compactDark: ColorScheme = {
  ...dark,
  background: '#171C21',
  backgroundSecondary: '#222D35',
  card: '#20272E',
  text: '#F1F7F8',
  textSecondary: '#CCDAE1',
  textMuted: '#9FB3BF',
  accent: '#216F67',
  accentFg: '#99DED1',
  gold: '#A5D6DE',
  goldText: '#B1D9D5',
  border: '#40505B',
  tabBar: '#20272E',
  tabBarActive: '#99DED1',
  tabBarInactive: '#9FB3BF',
};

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
  dangerText: string;
  chaos: string;
  success: string;
};
