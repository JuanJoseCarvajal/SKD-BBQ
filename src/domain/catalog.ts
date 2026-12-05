/**
 * Product vocabulary shared by the public site and the Kitchen Design Studio (spec §9).
 * No prices, dimensions or appliance data live here: those come from SKD-approved, dated sources (spec §11, §12, §14).
 */
export const LAYOUT_IDS = ['linear', 'l-shaped', 'u-shaped', 'galley', 'island', 'kitchen-plus-island'] as const;
export type LayoutId = (typeof LAYOUT_IDS)[number];

export const FAMILY_IDS = ['essential', 'signature', 'bespoke'] as const;
export type FamilyId = (typeof FAMILY_IDS)[number];

export const STAGE_IDS = ['discover', 'design', 'build'] as const;
export type StageId = (typeof STAGE_IDS)[number];

/**
 * Schematic plan for each layout, in abstract grid units (not feet). Used only for the pictograms on the
 * marketing pages; the configurator uses its own dimensioned model (Phase 2).
 */
export interface PlanRect { x: number; y: number; w: number; h: number; role: 'counter' | 'grill' | 'island' }
export const LAYOUT_PLANS: Record<LayoutId, PlanRect[]> = {
  linear: [{ x: 1, y: 2, w: 10, h: 2, role: 'counter' }, { x: 4, y: 2, w: 3, h: 2, role: 'grill' }],
  'l-shaped': [
    { x: 1, y: 1, w: 10, h: 2, role: 'counter' }, { x: 1, y: 3, w: 2, h: 6, role: 'counter' },
    { x: 5, y: 1, w: 3, h: 2, role: 'grill' },
  ],
  'u-shaped': [
    { x: 1, y: 1, w: 10, h: 2, role: 'counter' }, { x: 1, y: 3, w: 2, h: 6, role: 'counter' },
    { x: 9, y: 3, w: 2, h: 6, role: 'counter' }, { x: 4.5, y: 1, w: 3, h: 2, role: 'grill' },
  ],
  galley: [
    { x: 1, y: 1, w: 10, h: 2, role: 'counter' }, { x: 1, y: 7, w: 10, h: 2, role: 'counter' },
    { x: 4, y: 1, w: 3, h: 2, role: 'grill' },
  ],
  island: [{ x: 2, y: 3, w: 8, h: 4, role: 'island' }, { x: 4.5, y: 3, w: 3, h: 2, role: 'grill' }],
  'kitchen-plus-island': [
    { x: 1, y: 1, w: 10, h: 2, role: 'counter' }, { x: 4, y: 1, w: 3, h: 2, role: 'grill' },
    { x: 3, y: 6, w: 6, h: 3, role: 'island' },
  ],
};
