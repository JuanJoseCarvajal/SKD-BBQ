import { useEffect, useMemo, useRef, useState } from 'react';
import { LinkButton } from '@arkansds/react';
import { computeGeometry, createConfiguration } from '../../domain/config.ts';
import { IsoView, type IsoStage } from '../../studio/IsoView.tsx';
import { useI18n } from '../../i18n/I18nProvider.tsx';
import { ROUTES } from '../../app/routes.ts';
import { PROJECT_PHOTOS } from '../../assets/projects/photos.ts';
import s from './BuildSequence.module.css';

/** Drawing stage shown for each of the four process steps: lines → design → render → finished. */
const STEP_STAGE: readonly IsoStage[] = [0, 3, 4, 4];

/**
 * The process in four steps (Imagine, Design, Build, Enjoy). One sample design drawn by the studio's own renderer
 * goes from line to render as each step scrolls into view; the last step swaps to a real SKD project photo when
 * one is available. Without JS or with reduced motion it is still a readable list next to the drawing.
 */
export function BuildSequence() {
  const { t } = useI18n();
  const b = t.home.build;
  const [step, setStep] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  const config = useMemo(() => ({ ...createConfiguration({ family: 'signature' }), tone: 'light' as const, lengths: [168, 108] }), []);
  const geometry = useMemo(() => computeGeometry(config), [config]);
  const photo = PROJECT_PHOTOS[1] ?? PROJECT_PHOTOS[0];
  const last = b.steps.length - 1;

  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.step));
    }, { rootMargin: '-45% 0px -45% 0px' });
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const showPhoto = photo && step === last;

  return (
    <section className={s.wrap} aria-labelledby="build-title" id="how-it-works">
      <header className={s.head}>
        <p className={s.eyebrow}>{b.eyebrow}</p>
        <h2 id="build-title" className={s.title}>{b.title}</h2>
        <p className={s.lead}>{b.lead}</p>
      </header>
      <div className={s.grid}>
        <figure className={s.figure} aria-hidden="true">
          <p className={s.fig}>{b.figLabel(step + 1, b.steps[step].name)}</p>
          <div className={s.drawing}>
            <div className={showPhoto ? `${s.layer} ${s.hidden}` : s.layer}>
              <IsoView config={config} geometry={geometry} stage={STEP_STAGE[step]} label="" />
            </div>
            {photo ? (
              <img className={showPhoto ? `${s.photo} ${s.shown}` : s.photo} src={photo.src} srcSet={photo.srcSet}
                sizes="(min-width: 1024px) 640px, 100vw" width={photo.width} height={photo.height} alt="" loading="lazy" decoding="async" />
            ) : null}
          </div>
          <div className={s.progress}>
            {b.steps.map((_, i) => <span key={i} className={i <= step ? `${s.seg} ${s.on}` : s.seg} />)}
          </div>
        </figure>
        <ol className={s.steps}>
          {b.steps.map((item, i) => (
            <li key={i} data-step={i} ref={(el) => { refs.current[i] = el; }} className={i === step ? `${s.step} ${s.active}` : s.step}>
              <span className={s.num}>{String(i + 1).padStart(2, '0')}</span>
              <h3 className={s.stepTitle}>{item.title}</h3>
              <p className={s.body}>{item.body}</p>
              {i === last ? <LinkButton href={ROUTES.designer.path} size="lg">{b.cta}</LinkButton> : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
