import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en, type Dictionary } from './en.ts';
import { es } from './es.ts';

export type Locale = 'en' | 'es';
const DICTIONARIES: Record<Locale, Dictionary> = { en, es };
const STORAGE_KEY = 'skd.locale';

interface I18nValue { locale: Locale; t: Dictionary; setLocale: (l: Locale) => void }
const I18nContext = createContext<I18nValue | null>(null);

function initialLocale(): Locale {
  try {
    const stored = globalThis.localStorage?.getItem(STORAGE_KEY);
    return stored === 'es' || stored === 'en' ? stored : 'en';
  } catch {
    return 'en';
  }
}

/** English first (spec §02); Spanish on request. The choice persists and sets `<html lang>`. */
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
