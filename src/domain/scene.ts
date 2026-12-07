/**
 * 3D scene description (spec §10, roadmap Phase 7). A pure, deterministic function of the same `Configuration` and
 * `Geometry` that drive the 2D plan, the quantities, the estimate and the rules: no randomness, no product data.
 *
 * The renderer (src/studio/model) only draws what this returns, so every number in the 3D view is testable here.
 *
 * Coordinates: inches. World X = plan x, world Z = plan y, world Y = height above the finished floor.
 *
 * PLANNING HEIGHTS AND SCHEMATIC SHAPES ARE NOT PRODUCT OR CONSTRUCTION DATA. Counter height, countertop thickness,
 * toe kick and the shapes of grills, doors and utility runs are round planning values so the model reads as a
 * kitchen. Exact heights, cutouts, structure and utility routes come from SKD and the manufacturer, and are confirmed
 * at the site assessment.
 */
import type { Configuration, Geometry, RunGeometry } from './config.ts';
import { MODULES, type ModuleGroup, type ModuleType, type Utility } from './modules.ts';

export type Vec3 = [number, number, number];

/** Construction sequence shown by the model, from line drawing to rendered kitchen. */
export const BUILD_STAGES = ['footprint', 'structure', 'utilities', 'equipment', 'surfaces', 'finished'] as const;
export type BuildStage = (typeof BUILD_STAGES)[number];
export const stageIndex = (s: BuildStage) => BUILD_STAGES.indexOf(s);

/** Planning values in inches (see file comment). `verified: false` until SKD confirms them per project. */
export const PLANNING_HEIGHTS = {
  /** Top of the base structure, under the countertop. */
  structure: 34.5,
  /** Countertop slab. Real thickness depends on the material chosen. */
  countertop: 1.5,
  /** Recess at the floor under the front face. */
  toeKick: 4,
  verified: false,
} as const;
export const COUNTER_HEIGHT = PLANNING_HEIGHTS.structure + PLANNING_HEIGHTS.countertop;

export type BoxKind = 'structure' | 'corner' | 'countertop' | 'front' | 'appliance' | 'basin';

export interface SceneBox {
  id: string;
  kind: BoxKind;
  stage: BuildStage;
  min: Vec3;
  max: Vec3;
  run?: number;
  /** Index into `Configuration.modules` for module parts. */
  module?: number;
  moduleType?: ModuleType;
  group?: ModuleGroup;
}

export type LineKind = 'outline' | 'frame' | 'detail' | 'swing';
export interface SceneLine {
  id: string;
  kind: LineKind;
  stage: BuildStage;
  /** Polyline. */
  points: Vec3[];
  module?: number;
}

export interface SceneUtility {
  id: string;
  utility: Utility;
  stage: 'utilities';
  points: Vec3[];
  module: number;
}

export type DimensionKind = 'run' | 'depth' | 'height' | 'aisle' | 'module';
export interface SceneDimension {
  id: string;
  kind: DimensionKind;
  stage: BuildStage;
  a: Vec3;
  b: Vec3;
  /** Measured value in inches, as shown on the label. */
  valueIn: number;
  run?: number;
  module?: number;
}

/**
 * Nodes of the line drawing: footprint and structure vertices (deduplicated), one node per module (its hotspot) and
 * one per utility source. The view draws them as points joined by the scene's lines.
 */
export type NodeKind = 'vertex' | 'module' | 'utility';
export interface SceneNode {
  id: string;
  kind: NodeKind;
  stage: BuildStage;
  at: Vec3;
  module?: number;
  utility?: Utility;
}

export interface SceneModule {
  index: number;
  type: ModuleType;
  run: number;
  width: number;
  /** Center of the module's front face at counter height, for labels and focus. */
  anchor: Vec3;
}

export interface KitchenScene {
  boxes: SceneBox[];
  lines: SceneLine[];
  utilities: SceneUtility[];
  dimensions: SceneDimension[];
  modules: SceneModule[];
  nodes: SceneNode[];
  bounds: { min: Vec3; max: Vec3 };
}

// ---------------------------------------------------------------- run frames

/** Unit vector (plan x, plan y) from the back of a run to the side people stand on. */
export function frontNormal(run: RunGeometry, runCount: number): [number, number] {
  switch (run.role) {
    case 'back': return [0, 1];
    case 'left': return [1, 0];
    case 'right': return [-1, 0];
    case 'front': return [0, -1];
    case 'island': return runCount === 1 ? [0, 1] : [0, -1];
  }
}

interface Frame {
  /** World point at `t` along the run (plan units), `d` inches back from the front face, height `h`. */
  at: (t: number, d: number, h: number) => Vec3;
  /** Along-run start and end of the run's outer rectangle. */
  t0: number;
  t1: number;
}

function frameOf(run: RunGeometry, depth: number, runCount: number): Frame {
  const [nx, ny] = frontNormal(run, runCount);
  const { x, y, w, h } = run.rect;
  if (run.horizontal) {
    const frontZ = ny > 0 ? y + depth : y;
    return { at: (t, d, hh) => [t, hh, frontZ - ny * d], t0: x, t1: x + w };
  }
  const frontX = nx > 0 ? x + depth : x;
  return { at: (t, d, hh) => [frontX - nx * d, hh, t], t0: y, t1: y + h };
}

const box = (a: Vec3, b: Vec3): { min: Vec3; max: Vec3 } => ({
  min: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])],
  max: [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])],
});

/** Closed rectangle in the plane of the run's cross-section at `t`. */
const section = (f: Frame, t: number, depth: number, h0: number, h1: number): Vec3[] => [
  f.at(t, 0, h0), f.at(t, depth, h0), f.at(t, depth, h1), f.at(t, 0, h1), f.at(t, 0, h0),
];

/** Quarter circle on the floor for a hinged door of width `w`, hinge at `hinge` along the run, opening toward `dir`. */
function swingArc(f: Frame, hinge: number, w: number, dir: 1 | -1, h: number): Vec3[] {
  const pts: Vec3[] = [f.at(hinge, 0, h)];
  for (let k = 0; k <= 8; k++) {
    const a = (Math.PI / 2) * (k / 8);
    pts.push(f.at(hinge + dir * w * Math.cos(a), -w * Math.sin(a), h));
  }
  pts.push(f.at(hinge, 0, h));
  return pts;
}

/** Height of the visible part above the counter, by type (schematic, not product data). */
const TOP_UNIT: Partial<Record<ModuleType, number>> = { grill: 14, griddle: 6, 'power-burner': 3, 'side-burner': 3 };
const FULL_FACE: ModuleType[] = ['refrigerator', 'beverage-chiller', 'ice-maker', 'storage-drawers', 'access-door', 'sink'];

// ---------------------------------------------------------------- scene

export function buildScene(c: Configuration, g: Geometry): KitchenScene {
  const D = c.depth;
  const { structure: HS, toeKick: TK } = PLANNING_HEIGHTS;
  const HC = COUNTER_HEIGHT;
  const runCount = g.runs.length;
  const boxes: SceneBox[] = [];
  const lines: SceneLine[] = [];
  const utilities: SceneUtility[] = [];
  const dimensions: SceneDimension[] = [];
  const modules: SceneModule[] = [];

  // Corners: one square each, counted once (same rule as computeQuantities).
  g.corners.forEach((r, i) => {
    const a: Vec3 = [r.x, 0, r.y];
    const b: Vec3 = [r.x + r.w, 0, r.y + r.h];
    boxes.push({ id: `corner-${i}`, kind: 'corner', stage: 'structure', ...box(a, [b[0], HS, b[2]]) });
    boxes.push({ id: `corner-top-${i}`, kind: 'countertop', stage: 'surfaces', ...box([a[0], HS, a[2]], [b[0], HC, b[2]]) });
    lines.push({ id: `corner-outline-${i}`, kind: 'outline', stage: 'footprint',
      points: [[a[0], 0, a[2]], [b[0], 0, a[2]], [b[0], 0, b[2]], [a[0], 0, b[2]], [a[0], 0, a[2]]] });
  });

  for (const r of g.runs) {
    const f = frameOf(r, D, runCount);
    // The run's own span excludes corner squares, so no volume is drawn twice.
    const s0 = f.t0 + (r.corners.includes('start') ? D : 0);
    const s1 = f.t1 - (r.corners.includes('end') && r.horizontal ? D : 0);
    boxes.push({ id: `run-${r.index}`, kind: 'structure', stage: 'structure', run: r.index, ...box(f.at(s0, 0, 0), f.at(s1, D, HS)) });
    boxes.push({ id: `run-top-${r.index}`, kind: 'countertop', stage: 'surfaces', run: r.index, ...box(f.at(s0, 0, HS), f.at(s1, D, HC)) });
    lines.push({ id: `run-outline-${r.index}`, kind: 'outline', stage: 'footprint',
      points: [f.at(s0, 0, 0), f.at(s1, 0, 0), f.at(s1, D, 0), f.at(s0, D, 0), f.at(s0, 0, 0)] });

    // Frame: a section at each run end and at each module edge.
    const cuts = new Set([s0, s1, ...r.modules.flatMap((m) => {
      const t = r.horizontal ? m.rect.x : m.rect.y;
      return [t, t + m.width];
    })]);
    [...cuts].sort((a, b) => a - b).forEach((t, k) => {
      lines.push({ id: `frame-${r.index}-${k}`, kind: 'frame', stage: 'structure', points: section(f, t, D, 0, HS) });
    });

    // Run length, measured behind the run at counter height (full outer length, as entered).
    dimensions.push({ id: `dim-run-${r.index}`, kind: 'run', stage: 'footprint', run: r.index, valueIn: r.length,
      a: f.at(f.t0, D + 14, HC), b: f.at(f.t1, D + 14, HC) });

    for (const m of r.modules) {
      const t0 = r.horizontal ? m.rect.x : m.rect.y;
      const t1 = t0 + m.width;
      const mid = (t0 + t1) / 2;
      const spec = MODULES[m.type];
      const base = { run: r.index, module: m.index, moduleType: m.type, group: spec.group };
      modules.push({ index: m.index, type: m.type, run: r.index, width: m.width, anchor: f.at(mid, 0, HC) });

      if (FULL_FACE.includes(m.type)) {
        boxes.push({ id: `front-${m.index}`, kind: 'front', stage: 'equipment', ...base, ...box(f.at(t0 + 1, -1, TK), f.at(t1 - 1, 0, HS - 1)) });
      } else {
        boxes.push({ id: `front-${m.index}`, kind: 'front', stage: 'equipment', ...base, ...box(f.at(t0 + 1, -1, HS - 9), f.at(t1 - 1, 0, HS - 1)) });
      }
      const top = TOP_UNIT[m.type];
      if (top) {
        boxes.push({ id: `appliance-${m.index}`, kind: 'appliance', stage: 'equipment', ...base, ...box(f.at(t0 + 1, 2, HC), f.at(t1 - 1, D - 6, HC + top)) });
      }
      if (m.type === 'sink') {
        boxes.push({ id: `basin-${m.index}`, kind: 'basin', stage: 'equipment', ...base, ...box(f.at(t0 + 3, 4, HC - 8), f.at(t1 - 3, D - 6, HC)) });
      }
      if (m.type === 'storage-drawers') {
        [1, 2].forEach((k) => {
          const h = TK + ((HS - 1 - TK) * k) / 3;
          lines.push({ id: `drawer-${m.index}-${k}`, kind: 'detail', stage: 'equipment', module: m.index, points: [f.at(t0 + 1, -1, h), f.at(t1 - 1, -1, h)] });
        });
      }
      if (m.type === 'access-door') {
        lines.push({ id: `door-split-${m.index}`, kind: 'detail', stage: 'equipment', module: m.index, points: [f.at(mid, -1, TK), f.at(mid, -1, HS - 1)] });
      }
      if (spec.hingedDoor) {
        // Door swing on the floor, so clearances and corner conflicts can be seen (rule door-at-corner).
        if (m.type === 'access-door') {
          lines.push({ id: `swing-${m.index}-a`, kind: 'swing', stage: 'equipment', module: m.index, points: swingArc(f, t0 + 1, (m.width - 2) / 2, 1, 0.5) });
          lines.push({ id: `swing-${m.index}-b`, kind: 'swing', stage: 'equipment', module: m.index, points: swingArc(f, t1 - 1, (m.width - 2) / 2, -1, 0.5) });
        } else {
          lines.push({ id: `swing-${m.index}`, kind: 'swing', stage: 'equipment', module: m.index, points: swingArc(f, t0 + 1, m.width - 2, 1, 0.5) });
        }
      }
      // Schematic utility runs: from behind the structure, under the floor line, up to the module. Routes are
      // illustrations only; supply, sizing and routing are set by licensed professionals on site.
      spec.utilities.forEach((u, k) => {
        const t = mid + (k - (spec.utilities.length - 1) / 2) * 4;
        const lift = 2 + k;
        utilities.push({ id: `util-${m.index}-${u}`, utility: u, stage: 'utilities', module: m.index, points: [
          f.at(t, D + 24, lift), f.at(t, D, lift), f.at(t, D / 2, lift), f.at(t, D / 2, HS - 10),
        ] });
      });
      dimensions.push({ id: `dim-module-${m.index}`, kind: 'module', stage: 'equipment', run: r.index, module: m.index, valueIn: m.width,
        a: f.at(t0, -8, HC), b: f.at(t1, -8, HC) });
    }
  }

  // Overall depth and height, at the outer end of the main run.
  const main = g.runs[0];
  if (main) {
    const f = frameOf(main, D, runCount);
    dimensions.push({ id: 'dim-depth', kind: 'depth', stage: 'footprint', run: 0, valueIn: D, a: f.at(f.t1 + 10, 0, HC), b: f.at(f.t1 + 10, D, HC) });
    dimensions.push({ id: 'dim-height', kind: 'height', stage: 'structure', run: 0, valueIn: HC, a: f.at(f.t1 + 10, D, 0), b: f.at(f.t1 + 10, D, HC) });
  }
  // Walkway between parallel runs.
  const second = g.runs.find((r) => r.role === 'front' || (r.role === 'island' && runCount > 1));
  if (main && second) {
    const x = second.rect.x + second.rect.w / 2;
    dimensions.push({ id: 'dim-aisle', kind: 'aisle', stage: 'footprint', valueIn: c.aisle,
      a: [x, 1, main.rect.y + main.rect.h], b: [x, 1, second.rect.y] });
  }

  // Nodes: box vertices on the floor (footprint) and at counter height (structure), each position once.
  const nodes: SceneNode[] = [];
  const seen = new Set<string>();
  for (const b of boxes.filter((x) => x.kind === 'structure' || x.kind === 'corner')) {
    for (const y of [0, HC]) {
      for (const [x, z] of [[b.min[0], b.min[2]], [b.max[0], b.min[2]], [b.max[0], b.max[2]], [b.min[0], b.max[2]]]) {
        const key = `${x.toFixed(3)}|${y}|${z.toFixed(3)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        nodes.push({ id: `v-${nodes.length}`, kind: 'vertex', stage: y === 0 ? 'footprint' : 'structure', at: [x, y, z] });
      }
    }
  }
  for (const m of modules) nodes.push({ id: `m-${m.index}`, kind: 'module', stage: 'equipment', at: m.anchor, module: m.index });
  for (const u of utilities) nodes.push({ id: `u-${u.module}-${u.utility}`, kind: 'utility', stage: 'utilities', at: u.points[0], module: u.module, utility: u.utility });

  // Bounds include the dimension lines, so framing keeps their labels in view.
  const pts = [...boxes.flatMap((b) => [b.min, b.max]), ...dimensions.filter((d) => d.kind !== 'module').flatMap((d) => [d.a, d.b])];
  const bounds = {
    min: [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i]))) as Vec3,
    max: [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i]))) as Vec3,
  };
  return { boxes, lines, utilities, dimensions, modules, nodes, bounds };
}

// ---------------------------------------------------------------- camera

export const VIEWS = ['perspective', 'top', 'front'] as const;
export type View = (typeof VIEWS)[number];

export interface CameraPose { position: Vec3; target: Vec3; fov: number }

/**
 * Camera that frames the whole kitchen for a view. Top and front use a narrow field of view from far away, so they
 * read almost like orthographic drawings while the camera can still glide between views.
 */
export function cameraFor(view: View, bounds: KitchenScene['bounds'], aspect = 16 / 10): CameraPose {
  const c: Vec3 = [0, 1, 2].map((i) => (bounds.min[i] + bounds.max[i]) / 2) as Vec3;
  const size: Vec3 = [0, 1, 2].map((i) => bounds.max[i] - bounds.min[i]) as Vec3;
  const fov = view === 'perspective' ? 38 : 16;
  const fit = (extentW: number, extentH: number) => {
    const half = Math.tan(((fov / 2) * Math.PI) / 180);
    return Math.max(extentH / 2 / half, extentW / 2 / (half * aspect)) * 1.18;
  };
  if (view === 'top') {
    const d = fit(size[0], size[2]) + size[1];
    return { position: [c[0], c[1] + d, c[2] + 0.01], target: c, fov };
  }
  if (view === 'front') {
    const d = fit(size[0], size[1]) + size[2] / 2;
    return { position: [c[0], c[1] + size[1] * 0.1, c[2] + d], target: c, fov };
  }
  const radius = Math.hypot(...size) / 2;
  const d = (radius / Math.sin(((fov / 2) * Math.PI) / 180)) * 0.82;
  const dir: Vec3 = [0.62, 0.55, 0.78];
  const n = Math.hypot(...dir);
  return { position: [c[0] + (dir[0] / n) * d, c[1] + (dir[1] / n) * d, c[2] + (dir[2] / n) * d], target: c, fov };
}

/** Items shown at a stage: everything whose stage is at or before it. */
export function visibleAt<T extends { stage: BuildStage }>(items: T[], stage: BuildStage): T[] {
  const k = stageIndex(stage);
  return items.filter((i) => stageIndex(i.stage) <= k);
}
