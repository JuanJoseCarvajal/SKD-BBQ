import { useRef, useState } from 'react';
import { Button, Icon, Link, LinkButton } from '@arkansds/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Image } from '@arkansds/react/image';
import { useI18n } from '../../i18n/I18nProvider.tsx';
import { LAYOUT_IDS } from '../../domain/catalog.ts';
import { INSTAGRAM_URL, ROUTES } from '../../app/routes.ts';
import { PROJECT_PHOTOS, type ProjectPhoto } from '../../assets/projects/photos.ts';
import { LayoutPlan } from './LayoutPlan.tsx';
import { BuildStory } from './BuildStory.tsx';
import { IsoView } from '../../studio/IsoView.tsx';
import { computeGeometry, createConfiguration } from '../../domain/config.ts';
import s from './HomePage.module.css';

const HERO_CONFIG = { ...createConfiguration({ family: 'signature' }), lengths: [168, 108], tone: 'medium' as const };
const HERO_GEOMETRY = computeGeometry(HERO_CONFIG);

function formatMonth(iso: string | undefined, locale: string) {
  if (!iso) return undefined;
  return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(new Date(iso));
}

/**
 * Home, in the editorial rhythm studied on madegood.space (adapted to ArkansDS and SKD, not copied):
 * a large real photo as "Fig. 00", the line-to-kitchen story as numbered figures, a horizontal walk-through of
 * built work, a one-line layout picker and one closing ask. Real photos come only from PROJECT_PHOTOS; without them
 * every slot falls back to the studio's own drawing or to the Instagram link.
 */
export function HomePage() {
  const { t, locale } = useI18n();
  const h = t.home;
  const hero = PROJECT_PHOTOS[0];
  const ctas = (
    <div className={s.ctaRow}>
      <LinkButton size="lg" href={ROUTES.designer.path}>{t.cta.design}</LinkButton>
      <LinkButton size="lg" variant="secondary" href={ROUTES.book.path}>{t.cta.book}</LinkButton>
    </div>
  );

  return (
    <>
      <section className={`${s.hero} ${hero ? s.heroWithPhoto : ''}`} aria-labelledby="hero-title">
        <div className={s.heroText}>
          <p className={s.eyebrow}>{h.eyebrow}</p>
          <h1 id="hero-title" className={s.display}>
            {h.title.split(/(?<=\.)\s+/).map((line, i) => <span key={i} className={s.line} style={{ animationDelay: `${i * 90}ms` }}>{line}</span>)}
          </h1>
          <p className={s.lead}>{h.lead}</p>
          {ctas}
          <p className={s.note}>{h.noAccount}</p>
        </div>
        {hero ? (
          <div className={s.heroMedia}>
            <Image ratio="wide" loading="eager" src={hero.src} srcSet={hero.srcSet} sizes="100vw" alt={hero.alt}
              caption={[h.hero.fig, h.projectsCaption(hero.place, formatMonth(hero.date, locale))].filter(Boolean).join(' · ')} />
            <BlueprintLines className={s.heroLines} />
          </div>
        ) : (
          <figure className={s.heroFigure}>
            <IsoView config={HERO_CONFIG} geometry={HERO_GEOMETRY} stage={4} label={h.heroFigure3d} />
            <figcaption className={s.caption}>{h.hero.fig} · {h.hero.noPhoto}</figcaption>
          </figure>
        )}
      </section>

      <BuildStory />

      <section className={s.section} aria-labelledby="projects-title">
        <header className={s.sectionHead}>
          <p className={s.eyebrow}>{h.walk.eyebrow}</p>
          <h2 id="projects-title" className={s.h2}>{h.projectsTitle}</h2>
          <p className={s.sectionLead}>{PROJECT_PHOTOS.length ? h.projectsLead : h.projectsBody}</p>
        </header>
        {PROJECT_PHOTOS.length ? <WalkThrough photos={PROJECT_PHOTOS} /> : null}
        {PROJECT_PHOTOS.length ? <p className={s.note}>{h.projectsPhotoNote}</p> : null}
        <Link href={INSTAGRAM_URL} external variant="standalone">{h.projectsInstagram}</Link>
      </section>

      <section className={s.section} aria-labelledby="layouts-title">
        <h2 id="layouts-title" className={s.h3}>{h.layoutsShort}</h2>
        <ul className={s.layouts}>
          {LAYOUT_IDS.map((id) => (
            <li key={id}>
              <Link href={`${ROUTES.designer.path}?layout=${id}`} variant="standalone">
                <span className={s.layoutTile}>
                  <span className={s.layoutPlan} aria-hidden="true"><LayoutPlan layout={id} /></span>
                  <span>{h.layouts[id].name}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${s.section} ${s.closing}`} aria-labelledby="closing-title">
        <h2 id="closing-title" className={s.h2}>{h.closingTitle}</h2>
        <p className={s.sectionLead}>{h.closingBody}</p>
        {ctas}
        <p className={s.note}>{h.safetyNote}</p>
      </section>
    </>
  );
}

/** Faint drafting lines over the hero photo: the drawing the photo grew from. Decorative only. */
function BlueprintLines({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 160 68.6" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path className={s.heroGuides} vectorEffect="non-scaling-stroke" d="M0 52 H160 M0 17 H160 M24 0 V68.6 M136 0 V68.6" />
      <path pathLength={1} vectorEffect="non-scaling-stroke" d="M24 52 L24 38 L96 38 L96 52 M96 38 L136 30" />
      <circle cx="24" cy="52" r="0.45" /><circle cx="96" cy="52" r="0.45" /><circle cx="24" cy="38" r="0.45" /><circle cx="96" cy="38" r="0.45" />
    </svg>
  );
}

/** Horizontal walk-through of built work: scroll-snap strip, a counter and previous/next buttons. */
function WalkThrough({ photos }: { photos: readonly ProjectPhoto[] }) {
  const { t, locale } = useI18n();
  const w = t.home.walk;
  const track = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  // The photo whose left edge is nearest the start of the strip is the current one.
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    let best = 0;
    Array.from(el.children).forEach((c, i) => {
      const d = Math.abs((c as HTMLElement).offsetLeft - el.offsetLeft - el.scrollLeft);
      const bd = Math.abs((el.children[best] as HTMLElement).offsetLeft - el.offsetLeft - el.scrollLeft);
      if (d < bd) best = i;
    });
    setCurrent(best);
  };

  const go = (i: number) => {
    const el = track.current;
    const next = Math.max(0, Math.min(photos.length - 1, i));
    const item = el?.children[next] as HTMLElement | undefined;
    if (!el || !item) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: item.offsetLeft - el.offsetLeft, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <div className={s.walk}>
      <ul ref={track} className={s.walkTrack} tabIndex={0} aria-label={w.label} onScroll={onScroll}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
        }}>
        {photos.map((p, i) => (
          <li key={p.src} data-index={i} className={s.walkItem}>
            <Image ratio="photo" src={p.src} srcSet={p.srcSet} sizes="(min-width: 1024px) 60vw, 85vw" alt={p.alt}
              caption={t.home.projectsCaption(p.place, formatMonth(p.date, locale)) || undefined} />
            {p.sourceUrl ? <Link href={p.sourceUrl} external variant="standalone">{w.source}</Link> : null}
          </li>
        ))}
      </ul>
      <div className={s.walkBar}>
        <p className={s.walkCount} aria-hidden="true">{w.counter(current + 1, photos.length)}</p>
        <div className={s.walkButtons}>
          <Button variant="secondary" size="sm" aria-label={w.prev} disabled={current === 0} onClick={() => go(current - 1)}>
            <Icon icon={ArrowLeft} size="sm" />
          </Button>
          <Button variant="secondary" size="sm" aria-label={w.next} disabled={current === photos.length - 1} onClick={() => go(current + 1)}>
            <Icon icon={ArrowRight} size="sm" />
          </Button>
        </div>
      </div>
    </div>
  );
}
