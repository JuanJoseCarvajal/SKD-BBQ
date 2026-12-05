import { describe, expect, it } from 'vitest';
import { LAYOUT_IDS, LAYOUT_PLANS } from './catalog.ts';
import { en } from '../i18n/en.ts';
import { es } from '../i18n/es.ts';

const keys = (o: object, p = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]));

describe('catalog', () => {
  it('has a plan for every layout, inside the 12×10 frame', () => {
    for (const id of LAYOUT_IDS) {
      expect(LAYOUT_PLANS[id].length).toBeGreaterThan(0);
      for (const r of LAYOUT_PLANS[id]) {
        expect(r.x + r.w).toBeLessThanOrEqual(12);
        expect(r.y + r.h).toBeLessThanOrEqual(10);
      }
    }
  });
});

describe('i18n', () => {
  it('Spanish covers every English key', () => {
    expect(keys(es).sort()).toEqual(keys(en).sort());
  });
  it('copy contains no prices', () => {
    expect(JSON.stringify(en)).not.toMatch(/\$\s?\d/);
    expect(JSON.stringify(es)).not.toMatch(/\$\s?\d/);
  });
});
