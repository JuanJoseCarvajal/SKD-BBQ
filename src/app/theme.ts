import { applyTheme } from '@arkansds/tokens/preferences';

/** Light by default; dark only when the visitor picks it in the header. */
export type ColorSchemeChoice = 'light' | 'dark';
const STORAGE_KEY = 'skd.colorScheme';

export function storedColorScheme(): ColorSchemeChoice {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** Brand `skd` from ArkansDS in the chosen color scheme; contrast follows the user. Returns a cleanup. */
export function applySkdTheme(colorScheme: ColorSchemeChoice): () => void {
  try { localStorage.setItem(STORAGE_KEY, colorScheme); } catch { /* preference not kept */ }
  return applyTheme(document.documentElement, { brand: 'skd', colorScheme, contrast: 'system', density: 'comfortable' });
}
