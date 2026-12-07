import { Link } from '@arkansds/react';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { INSTAGRAM_URL, ROUTES } from '../app/routes.ts';
import s from './SiteFooter.module.css';

export function SiteFooter() {
  const { t } = useI18n();
  const groups = [
    { title: t.footer.explore, routes: [ROUTES.designer, ROUTES.layouts, ROUTES.materials, ROUTES.appliances, ROUTES.projects] },
    { title: t.footer.company, routes: [ROUTES.about, ROUTES.howItWorks, ROUTES.serviceAreas, ROUTES.faq] },
    { title: t.footer.customers, routes: [ROUTES.book, ROUTES.myProject] },
  ];
  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <div className={s.brand}>
          <p className={s.name}>{t.brand}</p>
          <p className={s.muted}>{t.footer.tagline}</p>
          <p className={s.muted}>{t.footer.serviceNote}</p>
          <Link href={INSTAGRAM_URL} external variant="standalone">Instagram</Link>
        </div>
        {groups.map((g) => (
          <nav key={g.title} aria-label={g.title} className={s.group}>
            <h2 className={s.groupTitle}>{g.title}</h2>
            <ul className={s.list}>
              {g.routes.map((r) => <li key={r.path}><Link href={r.path} variant="standalone">{r.label(t)}</Link></li>)}
            </ul>
          </nav>
        ))}
      </div>
      <p className={s.legal}>{t.footer.rights(new Date().getFullYear())}</p>
    </footer>
  );
}
