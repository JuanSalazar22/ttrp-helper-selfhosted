import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from 'react';
import { DEFAULT_LOCALE, isLocale, LOCALES } from './registry';
import { translate } from './translate';
import type { Locale, TKey, TParams } from './types';

export type TFunc = (key: TKey, params?: TParams) => string;

type Ctx = { locale: Locale; setLocale: (l: Locale) => void; t: TFunc };
const LocaleCtx = createContext<Ctx | null>(null);

export function LocaleProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
  onLocaleChange,
}: {
  children: ReactNode;
  initialLocale?: Locale;
  onLocaleChange?: (l: Locale) => void;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback(
    (l: Locale) => {
      if (!isLocale(l)) return;
      setLocaleState(l);
      onLocaleChange?.(l);
    },
    [onLocaleChange],
  );

  const t = useMemo<TFunc>(
    () => (key, params) => translate(LOCALES[locale].messages, LOCALES[DEFAULT_LOCALE].messages, key, params),
    [locale],
  );

  return <LocaleCtx.Provider value={{ locale, setLocale, t }}>{children}</LocaleCtx.Provider>;
}

export function useLocale() {
  const ctx = useContext(LocaleCtx);
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider');
  return { locale: ctx.locale, setLocale: ctx.setLocale };
}

export function useTranslation(): TFunc {
  const ctx = useContext(LocaleCtx);
  if (!ctx) throw new Error('useTranslation must be used within LocaleProvider');
  return ctx.t;
}
