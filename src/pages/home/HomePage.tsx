import { Link, LinkButton } from '@arkansds/react';
import { useI18n } from '../../i18n/I18nProvider.tsx';
import { LAYOUT_IDS } from '../../domain/catalog.ts';
import { INSTAGRAM_URL, ROUTES } from '../../app/routes.ts';
import { PROJECT_PHOTOS } from '../../assets/projects/photos.ts';
import { LayoutPlan } from './LayoutPlan.tsx';
import { BuildSequence } from './BuildSequence.tsx';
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
 * Home: deliberately quiet. Hero, the four-step process, a one-line layout picker, real work, and one closing ask.
 * Real photos come from PROJECT_PHOTOS; without them every slot falls back to the studio's own drawing.
 */
export function HomePage() {
  const { t, locale } = useI18n();
  const h = t.home;
  const hero = PROJECT_PHOTOS[0];
  const gallery = PROJECT_PHOTOS.slice(0, 4);
  const ctas = (
    <div className={s.ctaRow}>
      <LinkButton size="lg" href={ROUTES.designer.path}>{t.cta.design}</LinkButton>
      <LinkButton size="lg" variant="secondary" href={ROUTES.book.path}>{t.cta.book}</LinkButton>
    </div>
  );

  return (
    <>
      <section className={s.hero} aria-labelledby="hero-title">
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
          <figure className={s.heroPhoto}>
            <img src={hero.src} srcSet={hero.srcSet} sizes="(min-width: 1024px) 50vw, 100vw" width={hero.width} height={hero.height} alt={hero.alt} fetchPriority="high" />
            <figcaption className={s.caption}>{h.projectsCaption(hero.place, formatMonth(hero.date, locale))}</figcaption>
          </figure>
        ) : (
          <figure className={s.heroFigure}>
            <IsoView config={HERO_CONFIG} geometry={HERO_GEOMETRY} stage={4} label={h.heroFigure3d} />
            <figcaption className={s.caption}>{h.heroFigure3d}</figcaption>
          </figure>
        )}
      </section>

      <BuildSequence />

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

      <section className={s.section} aria-labelledby="projects-title">
        <header className={s.sectionHead}>
          <h2 id="projects-title" className={s.h2}>{h.projectsTitle}</h2>
          <p className={s.sectionLead}>{gallery.length ? h.projectsLead : h.projectsBody}</p>
        </header>
        {gallery.length ? (
          <>
            <ul className={s.gallery}>
              {gallery.map((p, i) => (
                <li key={p.src} className={i === 0 ? s.galleryWide : undefined}>
                  <figure className={s.galleryItem}>
                    <img src={p.src} srcSet={p.srcSet} sizes="(min-width: 1024px) 50vw, 100vw" width={p.width} height={p.height} alt={p.alt} loading="lazy" decoding="async" />
                    <figcaption className={s.caption}>{h.projectsCaption(p.place, formatMonth(p.date, locale))}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
            <p className={s.note}>{h.projectsPhotoNote}</p>
          </>
        ) : null}
        <Link href={INSTAGRAM_URL} external variant="standalone">{h.projectsInstagram}</Link>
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
