import { MODULES } from '../domain/modules.ts';
import type { Configuration, Geometry, RunGeometry } from '../domain/config.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { formatLength, type Units } from './format.ts';
import s from './PlanView.module.css';

const box = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x, y: r.y, width: r.w, height: r.h });

/** Illustrative countertop colors for the plan only; real products and colors come from SKD's material library. */
const TONE_FILL = { light: '#e8e2d8', medium: '#b8a994', dark: '#5d5650' } as const;

interface Props { config: Configuration; geometry: Geometry; units: Units; blockedRuns: number[] }

/** Dimensioned top view drawn from the configuration (spec §10). Inches are the drawing unit. */
export function PlanView({ config, geometry, units, blockedRuns }: Props) {
  const { t } = useI18n();
  const st = t.studio;
  const { bounds } = geometry;
  const size = Math.max(bounds.w, bounds.h);
  const fs = size / 34; // label size scales with the drawing so it reads the same at any kitchen size
  const m = fs * 3.2; // margin for dimension lines
  const vb = `${bounds.x - m} ${bounds.y - m} ${bounds.w + m * 2} ${bounds.h + m * 2}`;
  const summary = geometry.runs.map((r) => `${st.runNames[r.role]} ${formatLength(r.length, units)}`).join(', ');
  const used = [...new Set(config.modules.map((x) => x.type))];

  return (
    <figure className={s.figure}>
      <svg viewBox={vb} className={s.svg} role="img" aria-label={st.plan.label(summary)}>
        {geometry.runs.map((r) => (
          <rect key={`run${r.index}`} {...box(r.rect)} className={blockedRuns.includes(r.index) ? `${s.run} ${s.blocked}` : s.run}
            style={{ fill: TONE_FILL[config.tone] }} />
        ))}
        {geometry.corners.map((c, i) => <rect key={`c${i}`} {...box(c)} className={s.corner} style={{ fill: TONE_FILL[config.tone] }} />)}
        {geometry.runs.flatMap((r) => r.modules.map((mod, k) => {
          const g = MODULES[mod.type].group;
          const cx = mod.rect.x + mod.rect.w / 2;
          const cy = mod.rect.y + mod.rect.h / 2;
          return (
            <g key={`${r.index}-${k}`}>
              <rect {...box(mod.rect)} className={`${s.module} ${s[g]}`} />
              <text x={cx} y={cy} className={`${s.code} ${g === 'cooking' ? s.onCooking : ''}`} style={{ fontSize: fs * 0.9 }}
                dominantBaseline="central" textAnchor="middle">{st.moduleCodes[mod.type]}</text>
            </g>
          );
        }))}
        {geometry.runs.map((r) => <Dimension key={`d${r.index}`} run={r} fs={fs} units={units} />)}
        <DepthDimension run={geometry.runs[0]} depth={config.depth} fs={fs} units={units} />
      </svg>
      <figcaption className={s.caption}>
        <ul className={s.legend} aria-label={st.plan.legend}>
          {used.map((type) => (
            <li key={type}><span className={`${s.swatch} ${s[MODULES[type].group]}`} aria-hidden="true">{st.moduleCodes[type]}</span>{st.modules[type]}</li>
          ))}
        </ul>
        <p className={s.note}>{st.plan.notToScaleNote}</p>
      </figcaption>
    </figure>
  );
}

function Dimension({ run, fs, units }: { run: RunGeometry; fs: number; units: Units }) {
  const { x, y, w, h } = run.rect;
  const off = fs * 1.6;
  const tick = fs * 0.5;
  const label = formatLength(run.length, units);
  if (run.horizontal) {
    const below = run.role === 'front' || run.role === 'island';
    const ly = below ? y + h + off : y - off;
    return (
      <g className={s.dim}>
        <line x1={x} y1={ly} x2={x + w} y2={ly} />
        <line x1={x} y1={ly - tick} x2={x} y2={ly + tick} /><line x1={x + w} y1={ly - tick} x2={x + w} y2={ly + tick} />
        <text x={x + w / 2} y={below ? ly + fs * 1.1 : ly - fs * 0.45} textAnchor="middle" style={{ fontSize: fs }}>{label}</text>
      </g>
    );
  }
  const right = run.role === 'right';
  const lx = right ? x + w + off : x - off;
  const ty = y + h / 2;
  return (
    <g className={s.dim}>
      <line x1={lx} y1={y} x2={lx} y2={y + h} />
      <line x1={lx - tick} y1={y} x2={lx + tick} y2={y} /><line x1={lx - tick} y1={y + h} x2={lx + tick} y2={y + h} />
      <text x={right ? lx + fs * 0.45 : lx - fs * 0.45} y={ty} textAnchor="middle" style={{ fontSize: fs }}
        transform={`rotate(${right ? 90 : -90} ${right ? lx + fs * 0.45 : lx - fs * 0.45} ${ty})`}>{label}</text>
    </g>
  );
}

/** Depth callout on the main run's right edge, unless a right run already sits there. */
function DepthDimension({ run, depth, fs, units }: { run: RunGeometry; depth: number; fs: number; units: Units }) {
  if (!run || !run.horizontal || run.corners.includes('end')) return null;
  const { x, y, w } = run.rect;
  const lx = x + w + fs * 1.6;
  const tick = fs * 0.5;
  return (
    <g className={s.dim}>
      <line x1={lx} y1={y} x2={lx} y2={y + depth} />
      <line x1={lx - tick} y1={y} x2={lx + tick} y2={y} /><line x1={lx - tick} y1={y + depth} x2={lx + tick} y2={y + depth} />
      <text x={lx + fs * 0.45} y={y + depth / 2} textAnchor="middle" style={{ fontSize: fs * 0.85 }}
        transform={`rotate(90 ${lx + fs * 0.45} ${y + depth / 2})`}>{formatLength(depth, units)}</text>
    </g>
  );
}
