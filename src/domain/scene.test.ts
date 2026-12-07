import { describe, expect, it } from 'vitest';
import { LAYOUT_IDS } from './catalog.ts';
import { computeGeometry, computeQuantities, createConfiguration, type Configuration } from './config.ts';
import { BUILD_STAGES, COUNTER_HEIGHT, PLANNING_HEIGHTS, VIEWS, buildScene, cameraFor, visibleAt, type SceneBox } from './scene.ts';

const scene = (c: Configuration) => buildScene(c, computeGeometry(c));
const footprint = (b: SceneBox) => ((b.max[0] - b.min[0]) * (b.max[2] - b.min[2])) / 144;
const overlaps = (a: SceneBox, b: SceneBox) =>
  [0, 1, 2].every((i) => a.min[i] < b.max[i] - 1e-9 && b.min[i] < a.max[i] - 1e-9);

describe('3D scene from the configuration', () => {
  it('is deterministic', () => {
    const c = createConfiguration({ family: 'bespoke' });
    expect(JSON.stringify(scene(c))).toBe(JSON.stringify(scene(c)));
  });

  it.each(LAYOUT_IDS)('%s: countertop area equals the quantities (corners counted once)', (layout) => {
    const c = createConfiguration({ layout, family: 'signature' });
    const s = scene({ ...c, layout });
    const tops = s.boxes.filter((b) => b.kind === 'countertop');
    const area = tops.reduce((a, b) => a + footprint(b), 0);
    expect(Math.round(area * 10) / 10).toBe(computeQuantities({ ...c, layout }).countertopSqFt);
  });

  it.each(LAYOUT_IDS)('%s: structure volumes never overlap', (layout) => {
    const c = createConfiguration({ layout });
    const parts = scene(c).boxes.filter((b) => b.kind === 'structure' || b.kind === 'corner');
    for (let i = 0; i < parts.length; i++) for (let k = i + 1; k < parts.length; k++) expect(overlaps(parts[i], parts[k])).toBe(false);
  });

  it('places every module, pointing back at its index in the configuration', () => {
    const c = createConfiguration({ family: 'bespoke' });
    const s = scene(c);
    expect(s.modules.map((m) => m.index).sort((a, b) => a - b)).toEqual(c.modules.map((_, i) => i));
    for (const m of s.modules) expect(s.modules.find((x) => x.index === m.index)?.type).toBe(c.modules[m.index].type);
  });

  it('keeps module fronts inside their run span', () => {
    const c = createConfiguration({ family: 'signature' });
    const s = scene(c);
    const g = computeGeometry(c);
    for (const front of s.boxes.filter((b) => b.kind === 'front')) {
      const run = g.runs[front.run!];
      expect(front.min[0]).toBeGreaterThanOrEqual(run.rect.x - 1);
      expect(front.max[0]).toBeLessThanOrEqual(run.rect.x + run.rect.w + 1);
      expect(front.min[2]).toBeGreaterThanOrEqual(run.rect.y - 1);
      expect(front.max[2]).toBeLessThanOrEqual(run.rect.y + run.rect.h + 1);
    }
  });

  it('dimensions show the values the homeowner entered', () => {
    const c = { ...createConfiguration({ layout: 'galley' }), lengths: [150, 110], depth: 32, aisle: 60 };
    const d = scene(c).dimensions;
    expect(d.filter((x) => x.kind === 'run').map((x) => x.valueIn)).toEqual([150, 110]);
    expect(d.find((x) => x.kind === 'depth')?.valueIn).toBe(32);
    expect(d.find((x) => x.kind === 'aisle')?.valueIn).toBe(60);
    expect(d.find((x) => x.kind === 'height')?.valueIn).toBe(COUNTER_HEIGHT);
    // Each dimension line is as long as its value.
    for (const x of d.filter((x) => x.kind !== 'height')) {
      expect(Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1], x.b[2] - x.a[2])).toBeCloseTo(x.valueIn, 6);
    }
  });

  it('draws a utility run for each utility a module needs, and none for storage', () => {
    const c = { ...createConfiguration(), modules: [{ type: 'ice-maker' as const, run: 0 }, { type: 'access-door' as const, run: 0 }] };
    const u = scene(c).utilities;
    expect(u.map((x) => x.utility).sort()).toEqual(['electrical', 'water']);
    expect(u.every((x) => x.module === 0)).toBe(true);
  });

  it('shows a door swing for hinged doors only', () => {
    const c = { ...createConfiguration(), modules: [{ type: 'refrigerator' as const, run: 0 }, { type: 'grill' as const, run: 0 }, { type: 'access-door' as const, run: 0 }] };
    const swings = scene(c).lines.filter((l) => l.kind === 'swing');
    expect(swings.filter((l) => l.module === 0)).toHaveLength(1);
    expect(swings.filter((l) => l.module === 1)).toHaveLength(0);
    expect(swings.filter((l) => l.module === 2)).toHaveLength(2);
  });

  it('builds up stage by stage: only lines first, surfaces before the finished render', () => {
    const s = scene(createConfiguration({ family: 'signature' }));
    expect(visibleAt(s.boxes, 'footprint')).toHaveLength(0);
    expect(visibleAt(s.lines, 'footprint').every((l) => l.kind === 'outline')).toBe(true);
    expect(visibleAt(s.boxes, 'structure').every((b) => b.kind === 'structure' || b.kind === 'corner')).toBe(true);
    expect(visibleAt(s.boxes, 'equipment').some((b) => b.kind === 'countertop')).toBe(false);
    expect(visibleAt(s.boxes, 'finished')).toHaveLength(s.boxes.length);
    expect(BUILD_STAGES).toHaveLength(6);
  });

  it('marks planning heights as unverified', () => {
    expect(PLANNING_HEIGHTS.verified).toBe(false);
  });

  it.each(VIEWS)('%s camera looks at the center and keeps the kitchen in front of it', (view) => {
    const s = scene(createConfiguration({ layout: 'u-shaped' }));
    const pose = cameraFor(view, s.bounds);
    const center = [0, 1, 2].map((i) => (s.bounds.min[i] + s.bounds.max[i]) / 2);
    expect(pose.target).toEqual(center);
    const dist = Math.hypot(...pose.position.map((p, i) => p - center[i]));
    expect(dist).toBeGreaterThan(Math.hypot(...[0, 1, 2].map((i) => s.bounds.max[i] - s.bounds.min[i])) / 2);
  });

  it('has one node per vertex position, per module and per utility source', () => {
    const c = createConfiguration({ family: 'signature' });
    const s = scene(c);
    const keys = s.nodes.filter((n) => n.kind === 'vertex').map((n) => n.at.join('|'));
    expect(new Set(keys).size).toBe(keys.length);
    expect(s.nodes.filter((n) => n.kind === 'module')).toHaveLength(c.modules.length);
    expect(s.nodes.filter((n) => n.kind === 'utility')).toHaveLength(s.utilities.length);
    // L-shaped: back run, side run and one corner share edges, so vertices are fewer than 3 boxes × 8.
    expect(keys.length).toBeLessThan(24);
  });
});
