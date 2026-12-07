/**
 * Home page story: the page scroll builds a sample kitchen from its footprint lines to the finished render
 * (pattern studied in drawing-led sequences such as madegood.space: numbered figures that rebuild a house as you
 * scroll). The model is the same ModelView the Design Studio uses, driven by a curated starting configuration.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { LinkButton, ToggleButtonGroup } from '@arkansds/react';
import { computeGeometry, createConfiguration } from '../../domain/config.ts';
import { BUILD_STAGES, type BuildStage } from '../../domain/scene.ts';
import { ROUTES } from '../../app/routes.ts';
import { useI18n } from '../../i18n/I18nProvider.tsx';
import { photoForLayout } from '../../assets/projects/photos.ts';
import { ModelView } from '../../studio/model/ModelView.tsx';
import s from './BuildStory.module.css';

export function BuildStory() {
  const { t } = useI18n();
  const h = t.home;
  const m = t.model;
  const config = useMemo(() => ({ ...createConfiguration({ family: 'signature' }), countertop: 'porcelain' as const, cladding: 'stone-veneer' as const }), []);
  const geometry = useMemo(() => computeGeometry(config), [config]);
  const [stage, setStage] = useState<BuildStage>('footprint');
  const steps = useRef<(HTMLLIElement | null)[]>([]);
  // Wide screens: the scroll drives the build next to a sticky model. Narrow screens keep the sticky site header,
  // so the model stays in the flow and a stage picker steps through the build instead.
  const [wide, setWide] = useState(() => window.matchMedia?.('(min-width: 1024px)').matches ?? true);
  useEffect(() => {
    const q = window.matchMedia?.('(min-width: 1024px)');
    if (!q) return;
    const on = () => setWide(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    if (!wide) return;
    // The step crossing the middle band of the viewport sets the stage.
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setStage((e.target as HTMLElement).dataset.stage as BuildStage);
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [wide]);

  const cta = <LinkButton size="lg" href={`${ROUTES.designer.path}?family=signature&view=3d`}>{h.build.cta}</LinkButton>;
  const k = BUILD_STAGES.indexOf(stage);

  return (
    <section className={s.section} aria-labelledby="build-title">
      <header className={s.head}>
        <p className={s.eyebrow}>{h.build.eyebrow}</p>
        <h2 id="build-title" className={s.h2}>{h.build.title}</h2>
        <p className={s.lead}>{h.build.lead}</p>
      </header>
      <div className={s.layout}>
        <div className={s.sticky}>
          <ModelView config={config} geometry={geometry} units="imperial" controls="none" stage={stage} autoRotate photo={photoForLayout(config.layout)} />
          <p className={s.sample}>{h.build.sample}</p>
        </div>
        {!wide ? (
          <div className={s.compact}>
            <div className={s.stagePicker}>
              <ToggleButtonGroup label={m.stagesLabel} size="sm" value={[stage]} disallowEmptySelection
                onChange={(v) => v[0] && setStage(v[0] as BuildStage)}
                items={BUILD_STAGES.map((id, i) => ({ id, label: `${String(i + 1).padStart(2, '0')} ${m.stages[id].name}` }))} />
            </div>
            <p className={s.body} aria-live="polite"><strong>{m.fig(k + 1)} · {m.stages[stage].name}.</strong> {m.stages[stage].body}</p>
            <div>{cta}</div>
          </div>
        ) : (
        <ol className={s.steps}>
          {BUILD_STAGES.map((id, i) => (
            <li key={id} data-stage={id} ref={(el) => { steps.current[i] = el; }} className={`${s.step} ${stage === id ? s.current : ''}`}
              aria-current={stage === id ? 'step' : undefined}>
              <span className={s.fig}>{m.fig(i + 1)}</span>
              <h3 className={s.h3}>{m.stages[id].name}</h3>
              <p className={s.body}>{m.stages[id].body}</p>
            </li>
          ))}
          <li className={s.ctaStep}>
            {cta}
          </li>
        </ol>
        )}
      </div>
    </section>
  );
}
