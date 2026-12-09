/**
 * Preliminary estimate (spec §14), itemized from the same configuration. Prices come only from SKD-approved, dated
 * entries in `PRICE_BOOK`. It is empty until SKD supplies prices, so every line says it is confirmed at the site
 * assessment. Corners are counted once in quantities (see `computeQuantities`).
 */
import { computeQuantities, type Configuration } from './config.ts';
import { MODULE_TYPES, type ModuleType } from './modules.ts';

export interface PriceEntry { unitPriceUSD: number; unit: string; source: string; effectiveDate: string }
export type PriceKey = 'structure' | 'countertop' | 'cladding' | ModuleType | 'installation' | 'gas-connection'
  | 'electrical-connection' | 'water-connection' | 'delivery' | 'permits';

/** SKD-approved prices. Intentionally empty: no price is shown until SKD approves it with a source and date. */
export const PRICE_BOOK: Partial<Record<PriceKey, PriceEntry>> = {};

export type LineKind = 'structure' | 'countertop' | 'cladding' | 'module' | 'service';
export interface EstimateLine { key: PriceKey; kind: LineKind; quantity: number; unit: 'linear-ft' | 'sq-ft' | 'each' | 'lot'; amountUSD: number | null; price?: PriceEntry }
export interface Estimate { lines: EstimateLine[]; knownTotalUSD: number; pendingLines: number; stage: 'preliminary' }

export function computeEstimate(c: Configuration, book = PRICE_BOOK): Estimate {
  const q = computeQuantities(c);
  const raw: Omit<EstimateLine, 'amountUSD' | 'price'>[] = [
    { key: 'structure', kind: 'structure', quantity: q.structureLinearFt, unit: 'linear-ft' },
    { key: 'countertop', kind: 'countertop', quantity: q.countertopSqFt, unit: 'sq-ft' },
    { key: 'cladding', kind: 'cladding', quantity: q.structureLinearFt, unit: 'linear-ft' },
    ...MODULE_TYPES.filter((t) => q.modules[t]).map((t) => ({ key: t, kind: 'module' as const, quantity: q.modules[t]!, unit: 'each' as const })),
    { key: 'installation', kind: 'service', quantity: 1, unit: 'lot' },
    ...(q.utilities.gas ? [{ key: 'gas-connection' as const, kind: 'service' as const, quantity: 1, unit: 'lot' as const }] : []),
    ...(q.utilities.electrical ? [{ key: 'electrical-connection' as const, kind: 'service' as const, quantity: 1, unit: 'lot' as const }] : []),
    ...(q.utilities.water ? [{ key: 'water-connection' as const, kind: 'service' as const, quantity: 1, unit: 'lot' as const }] : []),
    { key: 'delivery', kind: 'service', quantity: 1, unit: 'lot' },
    { key: 'permits', kind: 'service', quantity: 1, unit: 'lot' },
  ];
  const lines = raw.map((l) => {
    const price = book[l.key];
    return { ...l, price, amountUSD: price ? Math.round(price.unitPriceUSD * l.quantity * 100) / 100 : null };
  });
  return {
    lines,
    knownTotalUSD: lines.reduce((a, l) => a + (l.amountUSD ?? 0), 0),
    pendingLines: lines.filter((l) => l.amountUSD === null).length,
    stage: 'preliminary',
  };
}
