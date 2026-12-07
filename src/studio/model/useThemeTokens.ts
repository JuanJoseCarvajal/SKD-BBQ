import { useEffect, useState, type RefObject } from 'react';

/**
 * Reads the ArkansDS tokens the 3D view needs from the theme of an element, so the WebGL drawing follows the same
 * `--ark-` tokens as the rest of the page. Re-reads when theme attributes change.
 */
const COLOR_TOKENS = {
  line: '--ark-color-text-primary',
  lineMuted: '--ark-color-text-secondary',
  grid: '--ark-color-border-default',
  gridStrong: '--ark-color-border-strong',
  background: '--ark-color-bg-canvas',
  surface: '--ark-color-bg-surface',
  accent: '--ark-color-action-primary-bg',
  gas: '--ark-color-text-warning',
  electrical: '--ark-color-text-info',
  water: '--ark-color-text-success',
  danger: '--ark-color-border-danger',
} as const;

export type ThemeColors = Record<keyof typeof COLOR_TOKENS, string>;
export interface ThemeTokens { colors: ThemeColors; durationMs: number; reducedMotion: boolean; dark: boolean }

const THEME_ATTRS = ['data-brand', 'data-color-scheme', 'data-contrast', 'data-density'] as const;

/** three.js colors take no alpha: #rrggbbaa → #rrggbb (the view sets its own opacities). */
const opaque = (v: string) => (/^#[0-9a-f]{8}$/i.test(v) ? v.slice(0, 7) : /^#[0-9a-f]{4}$/i.test(v) ? v.slice(0, 4) : v);

function read(el: Element): ThemeTokens {
  const css = getComputedStyle(el);
  const colors = Object.fromEntries(
    Object.entries(COLOR_TOKENS).map(([k, v]) => [k, opaque(css.getPropertyValue(v).trim()) || '#808080']),
  ) as ThemeColors;
  const raw = css.getPropertyValue('--ark-motion-duration-slow').trim();
  const ms = raw.endsWith('ms') ? parseFloat(raw) : raw.endsWith('s') ? parseFloat(raw) * 1000 : 300;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const dark = (el.getAttribute('data-color-scheme') ?? document.documentElement.getAttribute('data-color-scheme')) === 'dark';
  return { colors, durationMs: Number.isFinite(ms) ? ms : 300, reducedMotion, dark };
}

/**
 * Gives `ref`'s element the page theme (brand, contrast, density), the same attributes ArkansDS `applyTheme` sets on
 * <html>, and returns its tokens. `colorScheme: 'page'` (default) follows the page's light or dark scheme, so the
 * stage reads as ink on paper in light mode and as a blueprint at night in dark mode; a fixed value forces one.
 */
export function useThemeTokens(ref: RefObject<HTMLElement | null>, colorScheme: 'page' | 'dark' | 'light' = 'page'): ThemeTokens {
  const [tokens, setTokens] = useState<ThemeTokens>(() => read(document.documentElement));
  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const el = ref.current;
      if (el) {
        for (const a of THEME_ATTRS) {
          const v = a === 'data-color-scheme' && colorScheme !== 'page' ? colorScheme : root.getAttribute(a);
          if (v) el.setAttribute(a, v);
        }
      }
      setTokens(read(el ?? root));
    };
    update();
    const mo = new MutationObserver(update);
    mo.observe(root, { attributes: true, attributeFilter: [...THEME_ATTRS] });
    const queries = ['(prefers-reduced-motion: reduce)', '(prefers-contrast: more)'].map((q) => window.matchMedia(q));
    queries.forEach((q) => q.addEventListener('change', update));
    return () => { mo.disconnect(); queries.forEach((q) => q.removeEventListener('change', update)); };
  }, [ref, colorScheme]);
  return tokens;
}
