import { useEffect, useMemo, useRef, useState } from 'react';
import { LinkButton } from '@arkansds/react';
import { computeGeometry, createConfiguration } from '../../domain/config.ts';
import { IsoView, type IsoStage } from '../../studio/IsoView.tsx';
import { useI18n } from '../../i18n/I18nProvider.tsx';
import { ROUTES } from '../../app/routes.ts';
import s from './BuildSequence.module.css';

/**
 * "From line to finished kitchen": one sample design drawn by the studio's own renderer, advancing a stage as each
 * step scrolls into view (pattern taken from scroll-built architectural explainers). Without JS or with reduced
 * motion it is still a readable list of steps next to the finished drawing.
 */
export function BuildSequence() {
  const { t } = useI18n();
  const b = t.home.build;
  const [stage, setStage] = useState<IsoStage>(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  const config = useMemo(() => ({ ...createConfiguration({ family: 'signature' }), tone: 'light' as const, lengths: [168, 108] }), []);
  const geometry = useMemo(() => computeGeometry(config), [config]);

  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setStage(Number((e.target as HTMLElement).dataset.stage) as IsoStage);
    }, { rootMargin: '-45% 0px -45% 0px' });
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section className={s.wrap} aria-labelledby="build-title">
      <header className={s.head}>
        <p className={s.eyebrow}>{b.eyebrow}</p>
        <h2 id="build-title" className={s.title}>{b.title}</h2>
        <p className={s.lead}>{b.lead}</p>
      </header>
      <div className={s.grid}>
        <figure className={s.figure} aria-hidden="true">
          <p className={s.fig}>{b.figLabel(stage + 1, b.steps[stage].name)}</p>
          <div className={s.drawing}><IsoView config={config} geometry={geometry} stage={stage} label="" /></div>
          <div className={s.progress}>
            {b.steps.map((_, i) => <span key={i} className={i <= stage ? `${s.seg} ${s.on}` : s.seg} />)}
          </div>
        </figure>
        <ol className={s.steps}>
          {b.steps.map((step, i) => (
            <li key={i} data-stage={i} ref={(el) => { refs.current[i] = el; }} className={i === stage ? `${s.step} ${s.active}` : s.step}>
              <span className={s.num}>{String(i + 1).padStart(2, '0')}</span>
              <h3 className={s.stepTitle}>{step.title}</h3>
              <p className={s.body}>{step.body}</p>
              {i === b.steps.length - 1 ? <LinkButton href={`${ROUTES.designer.path}?view=3d`} size="lg">{b.cta}</LinkButton> : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
