import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en, type Dictionary } from './en.ts';
import { es } from './es.ts';

export type Locale = 'en' | 'es';
const DICTIONARIES: Record<Locale, Dictionary> = { en, es };
const STORAGE_KEY = 'skd.locale';

interface I18nValue { locale: Locale; t: Dictionary; setLocale: (l: Locale) => void }
const I18nContext = createContext<I18nValue | null>(null);

/** English only for now (owner decision 2026-12-07): there is no language switch, so a stored "es" is ignored. */
function initialLocale(): Locale {
  return 'en';
}

/** English (spec §02). Spanish stays in sync for when a switch returns. Sets `<html lang>`. */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  useEffect(() => {
    document.documentElement.lang = locale;
    try { localStorage.setItem(STORAGE_KEY, locale); } catch { /* preference not kept */ }
  }, [locale]);
  const value = useMemo(() => ({ locale, t: DICTIONARIES[locale], setLocale }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
