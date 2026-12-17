import { getLocales } from 'expo-localization';
import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

import { ar } from '@/i18n/strings/ar';
import { en, type Strings } from '@/i18n/strings/en';
import { fr } from '@/i18n/strings/fr';

export type { Strings };
export type Locale = 'en' | 'fr' | 'ar';

/** Languages offered in onboarding and Settings, each named in its own language. */
export const LANGUAGES: readonly { code: Locale; nativeName: string; englishName: string }[] = [
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic' },
  { code: 'fr', nativeName: 'Français', englishName: 'French' },
  { code: 'en', nativeName: 'English', englishName: 'English' },
];

const STRINGS: Record<Locale, Strings> = { en, fr, ar };
const LOCALE_KEY = 'medishelf.locale';
const ONBOARDED_KEY = 'medishelf.onboarded';

function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'fr' || value === 'ar';
}

/** The device language if the app speaks it, else English. */
function deviceLocale(): Locale {
  for (const { languageCode } of getLocales()) {
    if (isLocale(languageCode)) return languageCode;
  }
  return 'en';
}

function read(key: string): string | null {
  try {
    return Storage.getItemSync(key);
  } catch (error) {
    console.error('Could not read setting', key, error);
    return null;
  }
}

function write(key: string, value: string) {
  try {
    Storage.setItemSync(key, value);
  } catch (error) {
    console.error('Could not save setting', key, error);
  }
}

type I18nState = { locale: Locale; onboarded: boolean };

function initialState(): I18nState {
  const stored = read(LOCALE_KEY);
  return {
    locale: isLocale(stored) ? stored : deviceLocale(),
    onboarded: read(ONBOARDED_KEY) === '1',
  };
}

// A tiny external store: React reads it with useSyncExternalStore, and plain modules
// (alerts raised from services) read it with getStrings().
let state: I18nState = initialState();
const listeners = new Set<() => void>();

function update(next: Partial<I18nState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getState = () => state;

export function setLocale(locale: Locale) {
  if (locale === state.locale) return;
  write(LOCALE_KEY, locale);
  update({ locale });
}

/** Ends onboarding; the chosen language is kept for every later launch. */
export function completeOnboarding() {
  write(LOCALE_KEY, state.locale);
  write(ONBOARDED_KEY, '1');
  update({ onboarded: true });
}

export function isRTLLocale(locale: Locale): boolean {
  return locale === 'ar';
}

/** Strings for code outside React components. */
export function getStrings(): Strings {
  return STRINGS[state.locale];
}

export function useI18n() {
  const { locale, onboarded } = useSyncExternalStore(subscribe, getState, getState);
  const isRTL = isRTLLocale(locale);
  return {
    t: STRINGS[locale],
    locale,
    isRTL,
    direction: (isRTL ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    onboarded,
  };
}
