/**
 * Illustrative colors for the 3D preview (spec §10, §12). They only let the homeowner see the difference between
 * material categories and color families. They are NOT product colors, suppliers or finishes: those come from SKD's
 * approved material library with photos and samples. The view says so next to the model.
 */
import type { Cladding, Configuration, Countertop, Tone } from './config.ts';

export interface PreviewMaterial { color: string; roughness: number; metalness: number }

const TONE_SHIFT: Record<Tone, number> = { light: 0.18, medium: 0, dark: -0.32 };

const COUNTERTOP_BASE: Record<Countertop, Omit<PreviewMaterial, 'color'> & { rgb: [number, number, number] }> = {
  granite: { rgb: [150, 140, 128], roughness: 0.35, metalness: 0 },
  quartzite: { rgb: [196, 190, 180], roughness: 0.3, metalness: 0 },
  porcelain: { rgb: [210, 206, 200], roughness: 0.22, metalness: 0 },
  concrete: { rgb: [158, 155, 150], roughness: 0.85, metalness: 0 },
};
const CLADDING_BASE: Record<Cladding, Omit<PreviewMaterial, 'color'> & { rgb: [number, number, number] }> = {
  stucco: { rgb: [214, 204, 188], roughness: 0.95, metalness: 0 },
  'stone-veneer': { rgb: [160, 146, 128], roughness: 0.9, metalness: 0 },
  'porcelain-tile': { rgb: [180, 176, 170], roughness: 0.4, metalness: 0 },
  stainless: { rgb: [196, 200, 204], roughness: 0.36, metalness: 0.4 },
};
/** Neutral when the category is not chosen yet. */
const NEUTRAL = { rgb: [200, 198, 194] as [number, number, number], roughness: 0.7, metalness: 0 };
/** Appliance bodies: generic brushed metal, never a manufacturer's finish. */
export const APPLIANCE_PREVIEW: PreviewMaterial = { color: '#b4b8bd', roughness: 0.38, metalness: 0.35 };

const hex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
function shade([r, g, b]: [number, number, number], k: number): string {
  const f = (v: number) => (k >= 0 ? v + (255 - v) * k : v * (1 + k));
  return `#${hex(f(r))}${hex(f(g))}${hex(f(b))}`;
}

export function previewMaterials(c: Pick<Configuration, 'countertop' | 'cladding' | 'tone'>): { countertop: PreviewMaterial; cladding: PreviewMaterial } {
  const top = c.countertop ? COUNTERTOP_BASE[c.countertop] : NEUTRAL;
  const clad = c.cladding ? CLADDING_BASE[c.cladding] : NEUTRAL;
  const k = TONE_SHIFT[c.tone];
  return {
    countertop: { color: shade(top.rgb, k), roughness: top.roughness, metalness: top.metalness },
    // Stainless cabinetry keeps its own color; the color family applies to the other finishes.
    cladding: { color: shade(clad.rgb, c.cladding === 'stainless' ? 0 : k * 0.8), roughness: clad.roughness, metalness: clad.metalness },
  };
}
