/**
 * Deterministic parametric configuration model (spec §10). One `Configuration` drives the 2D plan, the selections,
 * the quantities, the estimate and the rules. All lengths are inches; metric is a display choice only.
 */
import { FAMILY_IDS, LAYOUT_IDS, type FamilyId, type LayoutId } from './catalog.ts';
import { GRILL_SIZES, MODULE_TYPES, MODULES, moduleWidth, type GrillSize, type ModuleType } from './modules.ts';

export const FUELS = ['natural-gas', 'lpg', 'not-sure'] as const;
export type Fuel = (typeof FUELS)[number];
export const COUNTERTOPS = ['granite', 'quartzite', 'porcelain', 'concrete'] as const;
export type Countertop = (typeof COUNTERTOPS)[number];
export const CLADDINGS = ['stucco', 'stone-veneer', 'porcelain-tile', 'stainless'] as const;
export type Cladding = (typeof CLADDINGS)[number];
export const TONES = ['light', 'medium', 'dark'] as const;
export type Tone = (typeof TONES)[number];

export type RunRole = 'back' | 'left' | 'right' | 'front' | 'island';

export interface Configuration {
  version: 1;
  layout: LayoutId;
  family: FamilyId | null;
  /** Run lengths in inches, in the order of `RUN_ROLES[layout]`. */
  lengths: number[];
  /** Counter depth in inches. */
  depth: number;
  /** Walkway between parallel runs (galley, kitchen + island), inches. */
  aisle: number;
  grillSize: GrillSize;
  /** Selected modules; `run` is the index into the layout's runs. */
  modules: { type: ModuleType; run: number }[];
  fuel: Fuel;
  countertop: Countertop | null;
  cladding: Cladding | null;
  tone: Tone;
}

export const RUN_ROLES: Record<LayoutId, RunRole[]> = {
  linear: ['back'],
  'l-shaped': ['back', 'left'],
  'u-shaped': ['back', 'left', 'right'],
  galley: ['back', 'front'],
  island: ['island'],
  'kitchen-plus-island': ['back', 'island'],
};

/** Input limits (inches). Planning bounds for the form, not construction limits. */
export const LIMITS = { length: { min: 48, max: 480 }, depth: { min: 24, max: 48 }, aisle: { min: 36, max: 120 } } as const;

/** Starting lengths per layout (inches). Planning defaults the homeowner replaces with their own space. */
const DEFAULT_LENGTHS: Record<LayoutId, number[]> = {
  linear: [144],
  'l-shaped': [144, 96],
  'u-shaped': [168, 96, 96],
  galley: [144, 120],
  island: [120],
  'kitchen-plus-island': [144, 96],
};

const FAMILY_PRESETS: Record<FamilyId, { layout: LayoutId; grillSize: GrillSize; modules: ModuleType[] }> = {
  essential: { layout: 'linear', grillSize: 36, modules: ['grill', 'storage-drawers', 'access-door'] },
  signature: { layout: 'l-shaped', grillSize: 36, modules: ['grill', 'side-burner', 'refrigerator', 'storage-drawers', 'access-door', 'sink'] },
  bespoke: { layout: 'u-shaped', grillSize: 48, modules: ['grill', 'griddle', 'power-burner', 'refrigerator', 'ice-maker', 'storage-drawers', 'access-door', 'sink'] },
};

/** Where a newly added module goes: cooking on the main run, cold and water on a secondary run when there is one. */
export function defaultRun(layout: LayoutId, type: ModuleType): number {
  const runs = RUN_ROLES[layout].length;
  if (runs === 1) return 0;
  const g = MODULES[type].group;
  if (g === 'cooking' || type === 'access-door') return 0;
  if (g === 'water') return runs - 1;
  return 1;
}

export function withModules(layout: LayoutId, types: ModuleType[]) {
  return types.map((type) => ({ type, run: defaultRun(layout, type) }));
}

export function createConfiguration(opts: { layout?: LayoutId; family?: FamilyId } = {}): Configuration {
  const preset = opts.family ? FAMILY_PRESETS[opts.family] : FAMILY_PRESETS.essential;
  const layout = opts.layout ?? preset.layout;
  return {
    version: 1,
    layout,
    family: opts.family ?? null,
    lengths: [...DEFAULT_LENGTHS[layout]],
    depth: 30,
    aisle: 48,
    grillSize: preset.grillSize,
    modules: withModules(layout, preset.modules),
    fuel: 'not-sure',
    countertop: null,
    cladding: null,
    tone: 'medium',
  };
}

/** Changing the layout keeps every module and choice; runs that disappear send their modules to run 0. */
export function changeLayout(c: Configuration, layout: LayoutId): Configuration {
  const runs = RUN_ROLES[layout].length;
  return {
    ...c,
    layout,
    lengths: DEFAULT_LENGTHS[layout].map((d, i) => c.lengths[i] ?? d),
    modules: c.modules.map((m) => (m.run < runs ? m : { ...m, run: defaultRun(layout, m.type) })),
  };
}

// ---------------------------------------------------------------- geometry

export interface Rect { x: number; y: number; w: number; h: number }
export interface PlacedModule {
  type: ModuleType; run: number; width: number; rect: Rect;
  /** offset along the run's usable span */
  offset: number;
  /** Index into `Configuration.modules`, so a view can point back at the selection. */
  index: number;
}
export interface RunGeometry {
  role: RunRole;
  index: number;
  length: number;
  /** Outer rectangle of the run in plan coordinates (inches, origin top-left of the back run). */
  rect: Rect;
  /** Length available for modules and counter after corners are removed. */
  usable: number;
  /** Ends shared with another run: 'start' / 'end' of the usable span. */
  corners: ('start' | 'end')[];
  horizontal: boolean;
  modules: PlacedModule[];
  moduleLength: number;
  freeLength: number;
}
export interface Geometry { runs: RunGeometry[]; corners: Rect[]; bounds: Rect }

/**
 * Lays the runs out and packs each run's modules left to right (by slot order), sharing free counter equally
 * between the gaps. Corners are squares of `depth` owned once by the back run's neighbours, never counted twice.
 */
export function computeGeometry(c: Configuration): Geometry {
  const roles = RUN_ROLES[c.layout];
  const D = c.depth;
  const L = (i: number) => c.lengths[i];
  const runs: Omit<RunGeometry, 'modules' | 'moduleLength' | 'freeLength'>[] = [];
  const corners: Rect[] = [];
  const back = L(0);

  roles.forEach((role, i) => {
    switch (role) {
      case 'back': {
        const left = roles.includes('left');
        const right = roles.includes('right');
        if (left) corners.push({ x: 0, y: 0, w: D, h: D });
        if (right) corners.push({ x: back - D, y: 0, w: D, h: D });
        runs.push({ role, index: i, length: back, rect: { x: 0, y: 0, w: back, h: D }, usable: back - D * (+left + +right),
          corners: [...(left ? ['start' as const] : []), ...(right ? ['end' as const] : [])], horizontal: true });
        break;
      }
      case 'left':
        runs.push({ role, index: i, length: L(i), rect: { x: 0, y: 0, w: D, h: L(i) }, usable: L(i) - D, corners: ['start'], horizontal: false });
        break;
      case 'right':
        runs.push({ role, index: i, length: L(i), rect: { x: back - D, y: 0, w: D, h: L(i) }, usable: L(i) - D, corners: ['start'], horizontal: false });
        break;
      case 'front': {
        const x = (back - L(i)) / 2;
        runs.push({ role, index: i, length: L(i), rect: { x, y: D + c.aisle, w: L(i), h: D }, usable: L(i), corners: [], horizontal: true });
        break;
      }
      case 'island': {
        const standalone = roles.length === 1;
        const x = standalone ? 0 : (back - L(i)) / 2;
        const y = standalone ? 0 : D + c.aisle;
        runs.push({ role, index: i, length: L(i), rect: { x, y, w: L(i), h: D }, usable: L(i), corners: [], horizontal: true });
        break;
      }
    }
  });

  const full: RunGeometry[] = runs.map((r) => {
    const mods = c.modules
      .map((m, order) => ({ ...m, order }))
      .filter((m) => m.run === r.index)
      .sort((a, b) => MODULES[a.type].slotOrder - MODULES[b.type].slotOrder || a.order - b.order);
    const widths = mods.map((m) => moduleWidth(m.type, c.grillSize));
    const moduleLength = widths.reduce((a, b) => a + b, 0);
    const freeLength = r.usable - moduleLength;
    const gap = mods.length ? Math.max(0, freeLength) / (mods.length + 1) : 0;
    const startPad = r.corners.includes('start') ? D : 0;
    let cursor = startPad + gap;
    const modules: PlacedModule[] = mods.map((m, k) => {
      const width = widths[k];
      const rect = r.horizontal
        ? { x: r.rect.x + cursor, y: r.rect.y, w: width, h: D }
        : { x: r.rect.x, y: r.rect.y + cursor, w: D, h: width };
      const placed = { type: m.type, run: m.run, width, rect, offset: cursor - startPad, index: m.order };
      cursor += width + gap;
      return placed;
    });
    return { ...r, modules, moduleLength, freeLength };
  });

  const xs = full.flatMap((r) => [r.rect.x, r.rect.x + r.rect.w]);
  const ys = full.flatMap((r) => [r.rect.y, r.rect.y + r.rect.h]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  return { runs: full, corners, bounds: { x: minX, y: minY, w: Math.max(...xs) - minX, h: Math.max(...ys) - minY } };
}

// ---------------------------------------------------------------- quantities

export interface Quantities {
  /** Linear feet of base structure (corners counted once). */
  structureLinearFt: number;
  /** Countertop area in square feet (corners counted once). */
  countertopSqFt: number;
  modules: Partial<Record<ModuleType, number>>;
  utilities: { gas: boolean; electrical: boolean; water: boolean };
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function computeQuantities(c: Configuration, g = computeGeometry(c)): Quantities {
  const linearIn = g.runs.reduce((a, r) => a + r.usable, 0) + g.corners.length * c.depth;
  const modules: Partial<Record<ModuleType, number>> = {};
  for (const m of c.modules) modules[m.type] = (modules[m.type] ?? 0) + 1;
  const utils = new Set(c.modules.flatMap((m) => MODULES[m.type].utilities));
  return {
    structureLinearFt: round1(linearIn / 12),
    countertopSqFt: round1((linearIn * c.depth) / 144),
    modules,
    utilities: { gas: utils.has('gas'), electrical: utils.has('electrical'), water: utils.has('water') },
  };
}

// ---------------------------------------------------------------- sharing

const clamp = (n: unknown, { min, max }: { min: number; max: number }, d: number) =>
  typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : d;
const oneOf = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);

/** Validates untrusted input (share links, saved data) into a well-formed configuration. */
export function sanitize(input: unknown): Configuration {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const layout = oneOf(o.layout, LAYOUT_IDS, 'linear');
  const base = createConfiguration({ layout });
  const runs = RUN_ROLES[layout].length;
  const lengths = base.lengths.map((d, i) => clamp(Array.isArray(o.lengths) ? o.lengths[i] : undefined, LIMITS.length, d));
  const mods = Array.isArray(o.modules) ? o.modules : base.modules;
  return {
    version: 1,
    layout,
    family: o.family === null ? null : oneOf(o.family, FAMILY_IDS, null as unknown as FamilyId) ?? null,
    lengths,
    depth: clamp(o.depth, LIMITS.depth, base.depth),
    aisle: clamp(o.aisle, LIMITS.aisle, base.aisle),
    grillSize: GRILL_SIZES.includes(o.grillSize as GrillSize) ? (o.grillSize as GrillSize) : base.grillSize,
    modules: mods.slice(0, 24).flatMap((m) => {
      const mm = (m && typeof m === 'object' ? m : {}) as Record<string, unknown>;
      if (!MODULE_TYPES.includes(mm.type as ModuleType)) return [];
      const type = mm.type as ModuleType;
      const run = typeof mm.run === 'number' && mm.run >= 0 && mm.run < runs ? Math.floor(mm.run) : defaultRun(layout, type);
      return [{ type, run }];
    }),
    fuel: oneOf(o.fuel, FUELS, 'not-sure'),
    countertop: o.countertop == null ? null : oneOf(o.countertop, COUNTERTOPS, null as unknown as Countertop) ?? null,
    cladding: o.cladding == null ? null : oneOf(o.cladding, CLADDINGS, null as unknown as Cladding) ?? null,
    tone: oneOf(o.tone, TONES, 'medium'),
  };
}

export function encodeConfiguration(c: Configuration): string {
  const json = JSON.stringify(c);
  return btoa(String.fromCharCode(...new TextEncoder().encode(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeConfiguration(s: string): Configuration | null {
  try {
    const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
    return sanitize(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}
