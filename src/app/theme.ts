import { applyTheme } from '@arkansds/tokens/preferences';

export type ColorSchemeChoice = 'system' | 'light' | 'dark';
const STORAGE_KEY = 'skd.colorScheme';

export function storedColorScheme(): ColorSchemeChoice {
  const v = globalThis.localStorage?.getItem(STORAGE_KEY);
  return v === 'light' || v === 'dark' ? v : 'system';
}

/** Brand `skd` from ArkansDS; color scheme and contrast follow the user unless they pick one. Returns a cleanup. */
export function applySkdTheme(colorScheme: ColorSchemeChoice): () => void {
  localStorage.setItem(STORAGE_KEY, colorScheme);
  return applyTheme(document.documentElement, { brand: 'skd', colorScheme, contrast: 'system', density: 'comfortable' });
}
