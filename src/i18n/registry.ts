import { en } from './en';
import { es } from './es';
import type { DeepPartial, Messages } from './types';

// Keys are persisted IDs. Labels are native names so players can always find their language.
export const LOCALES = {
  en: { label: 'English', messages: en },
  es: { label: 'Español', messages: es },
} as const satisfies Record<string, { label: string; messages: DeepPartial<Messages> }>;

export type Locale = keyof typeof LOCALES;
export const localeIds = Object.keys(LOCALES) as readonly Locale[];
export const DEFAULT_LOCALE = 'en' satisfies Locale;

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(LOCALES, value);
}

export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
