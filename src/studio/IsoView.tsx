import type { Configuration, Geometry, Rect } from '../domain/config.ts';
import { MODULES, type ModuleType } from '../domain/modules.ts';
import s from './IsoView.module.css';

/**
 * Axonometric view drawn from the same geometry as the plan (spec §10): one state, several views. It is an SVG
 * illustration, not a 3D model; the modular 3D viewer (React Three Fiber) is Phase 7.
 *
 * `stage` walks the "line to render" sequence: 0 site lines, 1 structure lines, 2 equipment lines, 3 materials,
 * 4 finished (shading and shadow).
 */
export type IsoStage = 0 | 1 | 2 | 3 | 4;

/** Planning counter height (in). Like module widths, verified on site. */
const HEIGHT = 36;
const TONE = { light: ['#efe9df', '#d9d0c2', '#c6bba9'], medium: ['#cbbca6', '#ab9b84', '#958670'], dark: ['#6e6760', '#56504a', '#46413c'] } as const;
const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;
const P = (x: number, y: number, z = 0) => [(x - y) * COS, (x + y) * SIN - z] as const;
const pts = (...p: (readonly [number, number])[]) => p.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ');

interface Box { r: Rect; z: number; h: number }

function faces(b: Box) {
  const { x, y, w, h: d } = b.r;
  const z0 = b.z, z1 = b.z + b.h;
  return {
    top: pts(P(x, y, z1), P(x + w, y, z1), P(x + w, y + d, z1), P(x, y + d, z1)),
    front: pts(P(x, y + d, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x, y + d, z1)),
    side: pts(P(x + w, y, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x + w, y, z1)),
  };
}

export function IsoView({ config, geometry, stage = 4, label }: { config: Configuration; geometry: Geometry; stage?: IsoStage; label: string }) {
  const { bounds } = geometry;
  const pad = Math.max(bounds.w, bounds.h) * 0.18;
  const site = { x: bounds.x - pad, y: bounds.y - pad, w: bounds.w + pad * 2, h: bounds.h + pad * 2 };
  const corners = [P(site.x, site.y), P(site.x + site.w, site.y), P(site.x + site.w, site.y + site.h), P(site.x, site.y + site.h)];
  const xs = corners.map((c) => c[0]), ys = [...corners.map((c) => c[1]), P(bounds.x, bounds.y, HEIGHT * 1.6)[1]];
  const vb = `${Math.min(...xs) - 10} ${Math.min(...ys) - 10} ${Math.max(...xs) - Math.min(...xs) + 20} ${Math.max(...ys) - Math.min(...ys) + 20}`;
  const tone = TONE[config.tone];
  const shaded = stage >= 3;

  // Corner squares belong to the back run, so side runs are drawn from the end of the corner. Then painter's order:
  // a box that lies wholly in front (larger y) or to the right (larger x) of another is drawn after it.
  const runs = geometry.runs.map((r) => {
    const cut = r.horizontal ? 0 : r.corners.includes('start') ? config.depth : 0;
    return { ...r, draw: { ...r.rect, y: r.rect.y + cut, h: r.rect.h - cut } };
  }).sort((a, b) => {
    const A = a.draw, B = b.draw;
    if (A.y >= B.y + B.h) return 1;
    if (B.y >= A.y + A.h) return -1;
    if (A.x >= B.x + B.w) return 1;
    if (B.x >= A.x + A.w) return -1;
    return 0;
  });

  return (
    <svg viewBox={vb} className={`${s.svg} ${shaded ? s.shaded : s.lines}`} role="img" aria-label={label}>
      <polygon points={pts(...corners)} className={s.site} />
      {stage >= 4 ? geometry.runs.map((r, i) => {
        const o = 14;
        const { x, y, w, h } = r.rect;
        return <polygon key={`sh${i}`} className={s.shadow} points={pts(P(x + o, y + o), P(x + w + o, y + o), P(x + w + o, y + h + o), P(x + o, y + h + o))} />;
      }) : null}
      {runs.map((r) => {
        const { x, y, w, h } = r.draw;
        if (stage === 0) return <polygon key={`fp${r.index}`} className={s.footprint} points={pts(P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h))} />;
        const f = faces({ r: r.draw, z: 0, h: HEIGHT });
        return (
          <g key={`r${r.index}`}>
            <polygon points={f.side} className={s.face} style={shaded ? { fill: tone[2] } : undefined} />
            <polygon points={f.front} className={s.face} style={shaded ? { fill: tone[1] } : undefined} />
            <polygon points={f.top} className={s.face} style={shaded ? { fill: tone[0] } : undefined} />
            {stage >= 2 ? r.modules.map((m, i) => <Module key={i} rect={m.rect} type={m.type} horizontal={r.horizontal} />) : null}
          </g>
        );
      })}
    </svg>
  );
}

function Module({ rect, type, horizontal }: { rect: Rect; type: ModuleType; horizontal: boolean }) {
  const { x, y, w, h } = rect;
  const spec = MODULES[type];
  const cooking = spec.group === 'cooking';
  const i = 2;
  const top = pts(P(x + i, y + i, HEIGHT), P(x + w - i, y + i, HEIGHT), P(x + w - i, y + h - i, HEIGHT), P(x + i, y + h - i, HEIGHT));
  // The visible front: y + h on horizontal runs, x + w on vertical ones.
  const door = horizontal
    ? pts(P(x + i, y + h, i * 2), P(x + w - i, y + h, i * 2), P(x + w - i, y + h, HEIGHT - i * 2), P(x + i, y + h, HEIGHT - i * 2))
    : pts(P(x + w, y + i, i * 2), P(x + w, y + h - i, i * 2), P(x + w, y + h - i, HEIGHT - i * 2), P(x + w, y + i, HEIGHT - i * 2));
  const grates = cooking ? [0.3, 0.5, 0.7].map((f) => horizontal
    ? pts(P(x + w * f, y + i * 2, HEIGHT), P(x + w * f, y + h - i * 2, HEIGHT))
    : pts(P(x + i * 2, y + h * f, HEIGHT), P(x + w - i * 2, y + h * f, HEIGHT))) : [];
  return (
    <g>
      <polygon points={top} className={`${s.mod} ${cooking ? s.cook : s[spec.group]}`} />
      {grates.map((g, k) => <polyline key={k} className={s.grate} points={g} />)}
      {spec.hingedDoor || spec.group === 'storage' ? <polygon points={door} className={s.door} /> : null}
    </g>
  );
}
