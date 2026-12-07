/**
 * "From line to kitchen": a full-screen, scroll-pinned story (rhythm studied on madegood.space, adapted).
 * The page scroll moves a horizontal track of six figures while the same sample kitchen builds itself in 3D,
 * from footprint lines to the finished render. Each figure is paired with a real SKD build at the same stage.
 * The model is the Design Studio's ModelView, driven by a curated starting configuration.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Icon, LinkButton } from '@arkansds/react';
import { Image } from '@arkansds/react/image';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { computeGeometry, createConfiguration } from '../../domain/config.ts';
import { BUILD_STAGES, type BuildStage } from '../../domain/scene.ts';
import { ROUTES } from '../../app/routes.ts';
import { photoForLayout, photoForStage } from '../../assets/projects/photos.ts';
import { useI18n } from '../../i18n/I18nProvider.tsx';
import { ModelView } from '../../studio/model/ModelView.tsx';
import s from './BuildStory.module.css';

const N = BUILD_STAGES.length;

export function BuildStory() {
  const { t, locale } = useI18n();
  const h = t.home;
  const m = t.model;
  const lang = locale === 'es' ? 'es' : 'en';
  const config = useMemo(() => ({ ...createConfiguration({ family: 'signature' }), countertop: 'porcelain' as const, cladding: 'stone-veneer' as const }), []);
  const geometry = useMemo(() => computeGeometry(config), [config]);
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0);
  const stage: BuildStage = BUILD_STAGES[k];

  // Scroll → continuous progress 0…N. The stage changes React state; the bar fills are written straight to CSS.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = section.current;
      if (!el || !pin.current) return;
      const r = el.getBoundingClientRect();
      const travel = Math.max(1, r.height - pin.current.offsetHeight);
      const p = Math.min(N, Math.max(0, (-r.top / travel) * N));
      pin.current.style.setProperty('--story-p', String(p));
      setK(Math.min(N - 1, Math.floor(p)));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf); };
  }, []);

  /** Scrolls the page to the middle of step i, so buttons and the scroll stay one control. */
  const go = useCallback((i: number) => {
    const el = section.current;
    if (!el || !pin.current) return;
    const next = Math.max(0, Math.min(N - 1, i));
    const top = el.getBoundingClientRect().top + window.scrollY;
    const travel = el.offsetHeight - pin.current.offsetHeight;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: top + ((next + 0.5) / N) * travel, behavior: reduced ? 'auto' : 'smooth' });
  }, []);

  const finishedPhoto = photoForLayout(config.layout);

  return (
    <section ref={section} className={s.story} style={{ ['--story-n' as string]: N }} aria-labelledby="build-title">
      <div ref={pin} className={s.pin}>
        <header className={s.top}>
          <div className={s.heading}>
            <p className={s.eyebrow}>{h.build.eyebrow}</p>
            <h2 id="build-title" className={s.h2}>{h.build.title}</h2>
          </div>
          <p className={s.figLabel} aria-hidden="true">{m.fig(k + 1)} · {m.stages[stage].name}</p>
        </header>

        <div className={s.stageArea}>
          <div className={s.copy}>
            <div className={s.track} style={{ transform: `translateX(${-k * 100}%)` }}>
              {BUILD_STAGES.map((id, i) => (
                <article key={id} className={s.panel} aria-hidden={i !== k} inert={i !== k}>
                  <p className={s.big} aria-hidden="true">{String(i + 1).padStart(2, '0')}</p>
                  <h3 className={s.title}>{m.stages[id].name}</h3>
                  <p className={s.body}>{m.stages[id].body}</p>
                </article>
              ))}
            </div>
            <p className={s.live} aria-live="polite">{m.fig(k + 1)} · {m.stages[stage].name}. {m.stages[stage].body}</p>
          </div>

          <div className={s.model}>
            <ModelView config={config} geometry={geometry} units="imperial" controls="none" stage={stage} autoRotate bare
              className={s.modelView} />
            <div className={s.photos}>
              {BUILD_STAGES.map((id, i) => {
                const ph = id === 'finished' ? finishedPhoto ?? photoForStage(id) : photoForStage(id);
                return (
                  <div key={id} className={`${s.photoCard} ${i === k ? s.photoOn : ''}`} aria-hidden={i !== k}>
                    {ph ? (
                      <Image ratio="landscape" src={ph.src} srcSet={ph.srcSet} sizes="(min-width: 1024px) 22vw, 45vw" alt={ph.alt[lang]}
                        loading="lazy" caption={`${h.build.realBuild} · ${m.stages[id].name}`} />
                    ) : <p className={s.linesOnly}>{h.build.linesOnly}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <footer className={s.bottom}>
          <ol className={s.segments} aria-hidden="true">
            {BUILD_STAGES.map((id, i) => (
              <li key={id} style={{ ['--i' as string]: i }}>
                <span className={s.segLabel}>{String(i + 1).padStart(2, '0')} {m.stages[id].name}</span>
                <span className={s.segBar}><span className={s.segFill} /></span>
              </li>
            ))}
          </ol>
          <div className={s.controls}>
            <p className={s.hint} aria-hidden="true"><span className={s.hintLine} />{k < N - 1 ? h.build.scrollHint : h.build.sample}</p>
            <p className={s.counter} aria-hidden="true">{h.build.counter(k + 1, N)}</p>
            <div className={s.buttons}>
              <Button variant="secondary" size="sm" aria-label={h.build.prev} disabled={k === 0} onClick={() => go(k - 1)}><Icon icon={ArrowLeft} size="sm" /></Button>
              <Button variant="secondary" size="sm" aria-label={h.build.next} disabled={k === N - 1} onClick={() => go(k + 1)}><Icon icon={ArrowRight} size="sm" /></Button>
              <LinkButton size="sm" href={`${ROUTES.designer.path}?family=signature&view=3d`}>{h.build.cta}</LinkButton>
            </div>
          </div>
        </footer>
      </div>
    </section>
  );
}
