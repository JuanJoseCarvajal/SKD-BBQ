/**
 * Deterministic compatibility rules (spec §13). No AI, no randomness: the same configuration always yields the same
 * findings. Anything that depends on unverified manufacturer data, utilities, ventilation, structure or outdoor
 * suitability is reported as `pending-review` — never as passed. A configuration is never "construction-ready" here.
 */
import { computeGeometry, type Configuration, type Geometry } from './config.ts';
import { MODULES, type ModuleType } from './modules.ts';

export type Severity = 'blocking' | 'warning' | 'improvement' | 'pending-review';
export type RuleId =
  | 'run-too-short' | 'run-overflow' | 'no-cooking' | 'grill-no-landing' | 'no-prep-space' | 'door-at-corner'
  | 'planning-widths' | 'gas-supply' | 'fuel-unknown' | 'electrical-supply' | 'water-supply' | 'ventilation-clearances'
  | 'material-suitability' | 'site-verification';

export interface Finding {
  id: RuleId;
  severity: Severity;
  /** Run index when the finding is about one run. */
  run?: number;
  /** Values for the message template (amounts in inches). */
  data?: Record<string, number | string>;
}

export type Status = 'blocked' | 'needs-attention' | 'pending-review';

const SEVERITY_ORDER: Severity[] = ['blocking', 'warning', 'improvement', 'pending-review'];

export function evaluate(c: Configuration, g: Geometry = computeGeometry(c)): { findings: Finding[]; status: Status } {
  const f: Finding[] = [];

  for (const r of g.runs) {
    if (r.usable <= 0) f.push({ id: 'run-too-short', severity: 'blocking', run: r.index, data: { usable: r.usable } });
    else if (r.freeLength < 0) f.push({ id: 'run-overflow', severity: 'blocking', run: r.index, data: { over: -r.freeLength } });
  }

  const has = (t: ModuleType) => c.modules.some((m) => m.type === t);
  const cooking = c.modules.some((m) => MODULES[m.type].group === 'cooking');
  if (!cooking) f.push({ id: 'no-cooking', severity: 'warning' });

  for (const r of g.runs) {
    if (r.freeLength <= 0 && r.modules.some((m) => m.type === 'grill')) {
      f.push({ id: 'grill-no-landing', severity: 'improvement', run: r.index });
    }
  }
  const free = g.runs.reduce((a, r) => a + Math.max(0, r.freeLength), 0);
  if (c.modules.length > 0 && free <= 0) f.push({ id: 'no-prep-space', severity: 'warning' });

  for (const r of g.runs) {
    if (!r.corners.includes('start')) continue;
    const first = r.modules[0];
    if (first && MODULES[first.type].hingedDoor && first.offset < 1) {
      f.push({ id: 'door-at-corner', severity: 'warning', run: r.index, data: { module: first.type } });
    }
  }

  if (c.modules.length) f.push({ id: 'planning-widths', severity: 'pending-review', data: { count: c.modules.length } });
  const utils = new Set(c.modules.flatMap((m) => MODULES[m.type].utilities));
  if (utils.has('gas')) {
    f.push({ id: 'gas-supply', severity: 'pending-review', data: { fuel: c.fuel } });
    if (c.fuel === 'not-sure') f.push({ id: 'fuel-unknown', severity: 'pending-review' });
  }
  if (utils.has('electrical')) f.push({ id: 'electrical-supply', severity: 'pending-review' });
  if (utils.has('water')) f.push({ id: 'water-supply', severity: 'pending-review' });
  if (has('grill') || has('griddle') || has('power-burner') || has('side-burner')) {
    f.push({ id: 'ventilation-clearances', severity: 'pending-review' });
  }
  if (c.countertop || c.cladding) f.push({ id: 'material-suitability', severity: 'pending-review' });
  f.push({ id: 'site-verification', severity: 'pending-review' });

  f.sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity));
  const status: Status = f.some((x) => x.severity === 'blocking')
    ? 'blocked'
    : f.some((x) => x.severity === 'warning' || x.severity === 'improvement') ? 'needs-attention' : 'pending-review';
  return { findings: f, status };
}
