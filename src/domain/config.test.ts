import { describe, expect, it } from 'vitest';
import {
  changeLayout, computeGeometry, computeQuantities, createConfiguration, decodeConfiguration, encodeConfiguration, sanitize,
} from './config.ts';
import { evaluate } from './rules.ts';
import { computeEstimate, PRICE_BOOK } from './estimate.ts';
import { LAYOUT_IDS } from './catalog.ts';

describe('geometry', () => {
  it('removes each corner once from the back run and once from the side run', () => {
    const c = { ...createConfiguration({ layout: 'u-shaped' }), lengths: [168, 96, 96], depth: 30, modules: [] };
    const g = computeGeometry(c);
    expect(g.runs.map((r) => r.usable)).toEqual([108, 66, 66]);
    expect(g.corners).toHaveLength(2);
  });

  it('counts corner area once in quantities', () => {
    const c = { ...createConfiguration({ layout: 'l-shaped' }), lengths: [120, 96], depth: 24, modules: [] };
    const q = computeQuantities(c);
    // usable 96 + 72, plus one 24-in corner = 192 in = 16 ft; area 192 × 24 = 4608 in² = 32 ft²
    expect(q.structureLinearFt).toBe(16);
    expect(q.countertopSqFt).toBe(32);
  });

  it('packs modules inside the usable span with equal free gaps', () => {
    const c = { ...createConfiguration({ layout: 'linear' }), lengths: [120], grillSize: 36 as const, modules: [{ type: 'grill' as const, run: 0 }] };
    const [run] = computeGeometry(c).runs;
    expect(run.freeLength).toBe(84);
    expect(run.modules[0].rect.x).toBe(42);
  });

  it('is deterministic', () => {
    for (const layout of LAYOUT_IDS) {
      const c = createConfiguration({ layout, family: 'bespoke' });
      expect(computeGeometry(c)).toEqual(computeGeometry(structuredClone(c)));
    }
  });
});

describe('rules', () => {
  it('blocks when modules do not fit a run', () => {
    const c = { ...createConfiguration({ layout: 'linear' }), lengths: [48], grillSize: 48 as const, modules: [{ type: 'grill' as const, run: 0 }, { type: 'sink' as const, run: 0 }] };
    const r = evaluate(c);
    expect(r.status).toBe('blocked');
    expect(r.findings[0]).toMatchObject({ id: 'run-overflow', severity: 'blocking', data: { over: 24 } });
  });

  it('never reports a configuration as construction-ready', () => {
    for (const layout of LAYOUT_IDS) {
      const r = evaluate(createConfiguration({ layout, family: 'essential' }));
      expect(r.findings.some((f) => f.id === 'site-verification')).toBe(true);
      expect(['blocked', 'needs-attention', 'pending-review']).toContain(r.status);
    }
  });

  it('sends gas, electrical and water to professional review', () => {
    const r = evaluate(createConfiguration({ family: 'bespoke' }));
    for (const id of ['gas-supply', 'electrical-supply', 'water-supply', 'planning-widths', 'ventilation-clearances', 'fuel-unknown']) {
      expect(r.findings.find((f) => f.id === id)?.severity).toBe('pending-review');
    }
  });

  it('flags a hinged door right against a corner', () => {
    const c = { ...createConfiguration({ layout: 'l-shaped' }), lengths: [144, 54], depth: 30, modules: [{ type: 'refrigerator' as const, run: 1 }] };
    expect(evaluate(c).findings.some((f) => f.id === 'door-at-corner')).toBe(true);
  });
});

describe('estimate', () => {
  it('shows no amount while SKD has approved no price', () => {
    expect(Object.keys(PRICE_BOOK)).toHaveLength(0);
    const e = computeEstimate(createConfiguration({ family: 'signature' }));
    expect(e.knownTotalUSD).toBe(0);
    expect(e.lines.every((l) => l.amountUSD === null)).toBe(true);
    expect(e.pendingLines).toBe(e.lines.length);
  });

  it('uses only dated, sourced prices when they exist', () => {
    const e = computeEstimate(createConfiguration({ family: 'essential' }), {
      grill: { unitPriceUSD: 100, unit: 'each', source: 'test', effectiveDate: '2026-01-01' },
    });
    expect(e.lines.find((l) => l.key === 'grill')?.amountUSD).toBe(100);
    expect(e.knownTotalUSD).toBe(100);
  });
});

describe('state', () => {
  it('keeps modules when the layout changes', () => {
    const c = changeLayout(createConfiguration({ family: 'bespoke' }), 'linear');
    expect(c.modules).toHaveLength(8);
    expect(c.modules.every((m) => m.run === 0)).toBe(true);
  });

  it('round-trips through a share link and rejects junk', () => {
    const c = createConfiguration({ family: 'signature' });
    expect(decodeConfiguration(encodeConfiguration(c))).toEqual(c);
    expect(decodeConfiguration('%%%')).toBeNull();
    const s = sanitize({ layout: 'galley', lengths: [99999, -5], modules: [{ type: 'rocket', run: 0 }, { type: 'sink', run: 9 }] });
    expect(s.lengths).toEqual([480, 48]);
    expect(s.modules).toEqual([{ type: 'sink', run: 1 }]);
  });
});
