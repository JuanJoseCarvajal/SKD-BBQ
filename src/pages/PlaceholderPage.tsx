import { Link, LinkButton } from '@arkansds/react';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { ROUTES, type RouteDef } from '../app/routes.ts';
import s from './home/HomePage.module.css';

/** Holds a site-map route until its roadmap phase ships, so navigation and links are real from day one. */
export function PlaceholderPage({ route }: { route: RouteDef }) {
  const { t } = useI18n();
  return (
    <section className={s.section} aria-labelledby="page-title">
      <h1 id="page-title" className={s.h2}>{route.label(t)}</h1>
      <p className={s.sectionLead}>{t.placeholder.comingSoon} {t.placeholder.phase(route.phase)}</p>
      <div className={s.ctaRow}>
        {route !== ROUTES.designer ? <LinkButton href={ROUTES.designer.path}>{t.cta.design}</LinkButton> : null}
        {route !== ROUTES.book ? <LinkButton variant="secondary" href={ROUTES.book.path}>{t.cta.book}</LinkButton> : null}
      </div>
      <Link href="/" variant="standalone">{t.placeholder.backHome}</Link>
    </section>
  );
}
