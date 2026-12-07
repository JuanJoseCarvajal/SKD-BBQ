import { useEffect, useRef, useState } from 'react';
import { Button, Icon, Link, LinkButton } from '@arkansds/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Image } from '@arkansds/react/image';
import { useI18n } from '../../i18n/I18nProvider.tsx';
import { LAYOUT_IDS } from '../../domain/catalog.ts';
import { INSTAGRAM_URL, ROUTES } from '../../app/routes.ts';
import { FINISHED_PHOTOS, PROJECT_PHOTOS, photoById, type ProjectPhoto } from '../../assets/projects/photos.ts';
import { useThemeTokens } from '../../studio/model/useThemeTokens.ts';
import { LayoutPlan } from './LayoutPlan.tsx';
import { BuildStory } from './BuildStory.tsx';
import { IsoView } from '../../studio/IsoView.tsx';
import { computeGeometry, createConfiguration } from '../../domain/config.ts';
import s from './HomePage.module.css';

const HERO_CONFIG = { ...createConfiguration({ family: 'signature' }), lengths: [168, 108], tone: 'medium' as const };
const HERO_GEOMETRY = computeGeometry(HERO_CONFIG);
/** Walk-through: finished kitchens first, then a few construction moments. */
const WALK_IDS = ['pergola-canal', 'u-golf-front', 'kamado-linear', 'u-golf-sink', 'grill-detail', 'kamado-side', 'counter-install', 'board-linear'];
const WALK_PHOTOS = WALK_IDS.map((id) => PROJECT_PHOTOS.find((p) => p.id === id)).filter((p): p is ProjectPhoto => !!p);

function formatMonth(iso: string | undefined, locale: string) {
  if (!iso) return undefined;
  return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(new Date(iso));
}

/** Publishes the sticky site header's height as --skd-header-h, so full-screen sections fit below it. */
function useHeaderHeight() {
  useEffect(() => {
    const header = document.querySelector('header');
    if (!header) return;
    const set = () => document.documentElement.style.setProperty('--skd-header-h', `${header.getBoundingClientRect().height}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(header);
    return () => { ro.disconnect(); document.documentElement.style.removeProperty('--skd-header-h'); };
  }, []);
}

/**
 * Home: full-screen chapters in the editorial rhythm studied on madegood.space (adapted to ArkansDS and SKD,
 * not copied). Hero over a real SKD kitchen, the scroll-pinned line-to-kitchen story, a horizontal walk-through of
 * built work, the layout picker and one closing ask over a second real kitchen. Light and dark follow the page,
 * except the two photo chapters, which use the dark scheme so text reads on the photo.
 */
export function HomePage() {
  const { t, locale } = useI18n();
  const h = t.home;
  const lang = locale === 'es' ? 'es' : 'en';
  useHeaderHeight();
  const heroRef = useRef<HTMLElement>(null);
  const closingRef = useRef<HTMLElement>(null);
  useThemeTokens(heroRef, 'dark');
  useThemeTokens(closingRef, 'dark');
  const hero = photoById('u-golf-wide') ?? FINISHED_PHOTOS[0] ?? null;
  const closing = photoById('pergola-canal') ?? FINISHED_PHOTOS[1] ?? null;
  const ctas = (
    <div className={s.ctaRow}>
      <LinkButton size="lg" href={ROUTES.designer.path}>{t.cta.design}</LinkButton>
      <LinkButton size="lg" variant="secondary" href={ROUTES.book.path}>{t.cta.book}</LinkButton>
    </div>
  );

  return (
    <>
      <section ref={heroRef} className={`${s.screen} ${s.hero}`} aria-labelledby="hero-title">
        {hero ? (
          <figure className={s.heroMedia}>
            <img className={s.cover} src={hero.src} srcSet={hero.srcSet} sizes="100vw" width={hero.width} height={hero.height} alt={hero.alt[lang]} fetchPriority="high" />
            <figcaption className={s.heroCaption}>{h.hero.fig} · {h.hero.photoCaption}</figcaption>
          </figure>
        ) : (
          <figure className={s.heroFigure}>
            <IsoView config={HERO_CONFIG} geometry={HERO_GEOMETRY} stage={4} label={h.heroFigure3d} />
            <figcaption className={s.caption}>{h.hero.fig} · {h.hero.noPhoto}</figcaption>
          </figure>
        )}
        <div className={s.heroText}>
          <p className={s.chip}>{h.eyebrow}</p>
          <h1 id="hero-title" className={s.display}>
            {h.title.split(/(?<=\.)\s+/).map((line, i) => <span key={i} className={s.line} style={{ animationDelay: `${i * 90}ms` }}>{line}</span>)}
          </h1>
          <p className={s.lead}>{h.lead}</p>
          {ctas}
          <p className={s.note}>{h.noAccount}</p>
        </div>
        <p className={s.scrollCue} aria-hidden="true"><span className={s.cueLine} />{h.hero.scroll}</p>
      </section>

      <BuildStory />

      <section className={`${s.screen} ${s.projects}`} aria-labelledby="projects-title">
        <header className={s.sectionHead}>
          <p className={s.eyebrow}>{h.walk.eyebrow}</p>
          <h2 id="projects-title" className={s.h2}>{h.projectsTitle}</h2>
          <p className={s.sectionLead}>{PROJECT_PHOTOS.length ? h.projectsLead : h.projectsBody}</p>
        </header>
        {PROJECT_PHOTOS.length ? <WalkThrough photos={WALK_PHOTOS.length ? WALK_PHOTOS : PROJECT_PHOTOS} /> : null}
        <div className={s.projectsFoot}>
          {PROJECT_PHOTOS.length ? <p className={s.note}>{h.projectsPhotoNote}</p> : null}
          <Link href={INSTAGRAM_URL} external variant="standalone">{h.projectsInstagram}</Link>
        </div>
      </section>

      <section className={`${s.screen} ${s.layoutsScreen}`} aria-labelledby="layouts-title">
        <header className={s.sectionHead}>
          <p className={s.eyebrow}>{t.nav.layouts}</p>
          <h2 id="layouts-title" className={s.h2}>{h.layoutsShort}</h2>
          <p className={s.sectionLead}>{h.layoutsLead}</p>
        </header>
        <ul className={s.layouts}>
          {LAYOUT_IDS.map((id, i) => (
            <li key={id} style={{ ['--d' as string]: i }}>
              <Link href={`${ROUTES.designer.path}?layout=${id}`} variant="standalone">
                <span className={s.layoutTile}>
                  <span className={s.layoutNum} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <span className={s.layoutPlan} aria-hidden="true"><LayoutPlan layout={id} /></span>
                  <span className={s.layoutName}>{h.layouts[id].name}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section ref={closingRef} className={`${s.screen} ${s.closing}`} aria-labelledby="closing-title">
        {closing ? (
          <figure className={s.heroMedia}>
            <img className={s.cover} src={closing.src} srcSet={closing.srcSet} sizes="100vw" width={closing.width} height={closing.height} alt={closing.alt[lang]} loading="lazy" />
            <figcaption className={s.heroCaption}>{h.hero.photoCaption}</figcaption>
          </figure>
        ) : null}
        <div className={s.closingText}>
          <h2 id="closing-title" className={s.display}>{h.closingTitle}</h2>
          <p className={s.lead}>{h.closingBody}</p>
          {ctas}
          <p className={s.note}>{h.safetyNote}</p>
        </div>
      </section>
    </>
  );
}

/** Horizontal walk-through of built work: scroll-snap strip, a counter and previous/next buttons. */
function WalkThrough({ photos }: { photos: readonly ProjectPhoto[] }) {
  const { t, locale } = useI18n();
  const lang = locale === 'es' ? 'es' : 'en';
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
            <Image ratio="photo" src={p.src} srcSet={p.srcSet} sizes="(min-width: 1024px) 60vw, 85vw" alt={p.alt[lang]}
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
