import { useEffect, useState } from 'react';

/**
 * Reads the ArkansDS tokens the 3D view needs from the active theme (brand, color scheme, contrast), so the WebGL
 * drawing follows the same `--ark-` tokens as the rest of the page. Re-reads when the theme attributes change.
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
export interface ThemeTokens { colors: ThemeColors; durationMs: number; reducedMotion: boolean }

/** three.js colors take no alpha: #rrggbbaa → #rrggbb (the view sets its own opacities). */
const opaque = (v: string) => (/^#[0-9a-f]{8}$/i.test(v) ? v.slice(0, 7) : /^#[0-9a-f]{4}$/i.test(v) ? v.slice(0, 4) : v);

function read(): ThemeTokens {
  const css = getComputedStyle(document.documentElement);
  const colors = Object.fromEntries(
    Object.entries(COLOR_TOKENS).map(([k, v]) => [k, opaque(css.getPropertyValue(v).trim()) || '#808080']),
  ) as ThemeColors;
  const raw = css.getPropertyValue('--ark-motion-duration-slow').trim();
  const ms = raw.endsWith('ms') ? parseFloat(raw) : raw.endsWith('s') ? parseFloat(raw) * 1000 : 300;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  return { colors, durationMs: Number.isFinite(ms) ? ms : 300, reducedMotion };
}

export function useThemeTokens(): ThemeTokens {
  const [tokens, setTokens] = useState(read);
  useEffect(() => {
    const update = () => setTokens(read());
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-brand', 'data-color-scheme', 'data-contrast', 'data-density', 'class', 'style'] });
    const queries = ['(prefers-reduced-motion: reduce)', '(prefers-color-scheme: dark)', '(prefers-contrast: more)'].map((q) => window.matchMedia(q));
    queries.forEach((q) => q.addEventListener('change', update));
    return () => { mo.disconnect(); queries.forEach((q) => q.removeEventListener('change', update)); };
  }, []);
  return tokens;
}
