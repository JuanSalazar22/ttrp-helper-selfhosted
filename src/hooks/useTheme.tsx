import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { light, dark, compactDark, compactLight, type ColorScheme } from '../tokens/colors';
import { spacing, radius, shadow } from '../tokens/spacing';
import { fontSize, fontWeight, textStyle, fontFamily } from '../tokens/typography';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ThemeStyle = 'illuminated' | 'compact';

export function resolveThemeStyle(value: string | null): ThemeStyle {
  return value === 'compact' ? 'compact' : 'illuminated';
}

const palettes = {
  illuminated: { light, dark },
  compact: { light: compactLight, dark: compactDark },
};

export function themeColors(style: ThemeStyle, isDark: boolean): ColorScheme {
  return palettes[style][isDark ? 'dark' : 'light'];
}

export type Theme = {
  colors: ColorScheme;
  spacing: typeof spacing;
  radius: typeof radius;
  shadow: typeof shadow;
  fontSize: typeof fontSize;
  fontWeight: typeof fontWeight;
  textStyle: typeof textStyle;
  fontFamily: typeof fontFamily;
  isDark: boolean;
  compact: boolean;
  headingFont: string;
};

type Ctx = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  style: ThemeStyle;
  setStyle: (style: ThemeStyle) => void;
  isDark: boolean;
};
const ThemeCtx = createContext<Ctx | null>(null);

type Props = {
  children: ReactNode;
  initialMode?: ThemeMode;
  initialStyle?: ThemeStyle;
  onModeChange?: (mode: ThemeMode) => void;
  onStyleChange?: (style: ThemeStyle) => void;
};

export function ThemeProvider({
  children, initialMode = 'system', initialStyle = 'illuminated', onModeChange, onStyleChange,
}: Props) {
  const scheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(initialMode);
  const [style, setStyleState] = useState<ThemeStyle>(initialStyle);
  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    onModeChange?.(m);
  }, [onModeChange]);
  const setStyle = useCallback((value: ThemeStyle) => {
    setStyleState(value);
    onStyleChange?.(value);
  }, [onStyleChange]);
  const isDark = mode === 'system' ? scheme === 'dark' : mode === 'dark';
  return <ThemeCtx.Provider value={{ mode, setMode, style, setStyle, isDark }}>{children}</ThemeCtx.Provider>;
}

export function useTheme(): Theme {
  const ctx = useContext(ThemeCtx);
  const scheme = useColorScheme();
  const isDark = ctx ? ctx.isDark : scheme === 'dark';
  const style = ctx?.style ?? 'illuminated';
  const compact = style === 'compact';
  return {
    colors: themeColors(style, isDark), spacing, radius, shadow, fontSize, fontWeight, textStyle,
    fontFamily, isDark, compact, headingFont: compact ? fontFamily.sans : fontFamily.serif,
  };
}

export function useThemeMode() {
  const ctx = useContext(ThemeCtx);
  if (!ctx) throw new Error('useThemeMode must be used within ThemeProvider');
  return ctx;
}
