import { LAYOUT_PLANS, type LayoutId } from '../../domain/catalog.ts';
import s from './LayoutPlan.module.css';

/** Schematic top view of a layout (not to scale). Decorative unless `title` is given. */
export function LayoutPlan({ layout, title, large = false }: { layout: LayoutId; title?: string; large?: boolean }) {
  return (
    <svg viewBox="0 0 12 10" className={large ? `${s.plan} ${s.large}` : s.plan} role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true} aria-label={title}>
      <rect x="0.25" y="0.25" width="11.5" height="9.5" className={s.patio} />
      {LAYOUT_PLANS[layout].map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} className={s[r.role]} />
      ))}
      {LAYOUT_PLANS[layout].filter((r) => r.role === 'grill').map((r, i) => (
        <g key={`b${i}`} className={s.burners}>
          {[0.25, 0.5, 0.75].map((f) => <circle key={f} cx={r.x + r.w * f} cy={r.y + r.h / 2} r={0.28} />)}
        </g>
      ))}
    </svg>
  );
}
