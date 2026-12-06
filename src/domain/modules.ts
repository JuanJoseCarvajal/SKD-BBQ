/**
 * Generic module types for the configurator (spec §09, §11). Manufacturer-independent: a catalog product (for example
 * a DCS Series 7 grill) will later map onto a module type with its verified dimensions, cutout, utilities and price.
 *
 * PLANNING WIDTHS ARE NOT PRODUCT DATA. They only let the 2D plan and the fit rules work before the catalog is
 * verified. Grill widths (30/36/48 in) are the nominal sizes named in the spec; every other width is a round planning
 * value. Each module therefore carries `widthVerified: false`, and the rules engine flags it for professional review.
 */
export const MODULE_TYPES = [
  'grill', 'side-burner', 'power-burner', 'griddle',
  'refrigerator', 'beverage-chiller', 'ice-maker', 'sink', 'storage-drawers', 'access-door',
] as const;
export type ModuleType = (typeof MODULE_TYPES)[number];

export type Utility = 'gas' | 'electrical' | 'water';
export type ModuleGroup = 'cooking' | 'refrigeration' | 'water' | 'storage';

export const GRILL_SIZES = [30, 36, 48] as const;
export type GrillSize = (typeof GRILL_SIZES)[number];

export interface ModuleSpec {
  type: ModuleType;
  group: ModuleGroup;
  /** Planning width in inches (see file comment). For the grill this depends on the chosen size. */
  planningWidth: number;
  widthVerified: false;
  utilities: Utility[];
  /** Has a front door that swings (refrigerator, chiller, ice maker, access door). */
  hingedDoor: boolean;
  /** Left-to-right order inside a run, so the plan reads naturally: cold, storage, cooking, cleaning. */
  slotOrder: number;
}

export const MODULES: Record<ModuleType, ModuleSpec> = {
  grill: { type: 'grill', group: 'cooking', planningWidth: 36, widthVerified: false, utilities: ['gas'], hingedDoor: false, slotOrder: 3 },
  'side-burner': { type: 'side-burner', group: 'cooking', planningWidth: 15, widthVerified: false, utilities: ['gas'], hingedDoor: false, slotOrder: 4 },
  'power-burner': { type: 'power-burner', group: 'cooking', planningWidth: 24, widthVerified: false, utilities: ['gas'], hingedDoor: false, slotOrder: 4 },
  griddle: { type: 'griddle', group: 'cooking', planningWidth: 30, widthVerified: false, utilities: ['gas'], hingedDoor: false, slotOrder: 2 },
  refrigerator: { type: 'refrigerator', group: 'refrigeration', planningWidth: 24, widthVerified: false, utilities: ['electrical'], hingedDoor: true, slotOrder: 0 },
  'beverage-chiller': { type: 'beverage-chiller', group: 'refrigeration', planningWidth: 24, widthVerified: false, utilities: ['electrical'], hingedDoor: true, slotOrder: 0 },
  'ice-maker': { type: 'ice-maker', group: 'refrigeration', planningWidth: 15, widthVerified: false, utilities: ['electrical', 'water'], hingedDoor: true, slotOrder: 1 },
  sink: { type: 'sink', group: 'water', planningWidth: 24, widthVerified: false, utilities: ['water'], hingedDoor: false, slotOrder: 6 },
  'storage-drawers': { type: 'storage-drawers', group: 'storage', planningWidth: 18, widthVerified: false, utilities: [], hingedDoor: false, slotOrder: 1 },
  'access-door': { type: 'access-door', group: 'storage', planningWidth: 30, widthVerified: false, utilities: [], hingedDoor: true, slotOrder: 5 },
};

export function moduleWidth(type: ModuleType, grillSize: GrillSize): number {
  return type === 'grill' ? grillSize : MODULES[type].planningWidth;
}
