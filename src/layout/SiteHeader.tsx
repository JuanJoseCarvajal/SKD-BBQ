import { useNavigate } from 'react-router';
import { Button, Link } from '@arkansds/react';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { ROUTES } from '../app/routes.ts';
import logo from '../assets/skd-logo.svg';
import s from './SiteHeader.module.css';

export function SiteHeader() {
  const { t, locale, setLocale } = useI18n();
  const navigate = useNavigate();
  const primaryNav = [ROUTES.designer, ROUTES.projects, ROUTES.layouts, ROUTES.howItWorks];
  return (
    <header className={s.header}>
      <div className={s.inner}>
        <a href="/" className={s.logoLink} aria-label={`${t.brand}, home`}>
          <img src={logo} alt="" className={s.logo} width={56} height={52} />
          <span className={s.wordmark}>Summer Kitchen Design</span>
        </a>
        <nav aria-label={t.nav.label} className={s.nav}>
          <ul className={s.navList}>
            {primaryNav.map((r) => (
              <li key={r.path}><Link href={r.path} variant="standalone">{r.label(t)}</Link></li>
            ))}
          </ul>
        </nav>
        <div className={s.actions}>
          <Link href={ROUTES.myProject.path} variant="standalone">{t.cta.myProject}</Link>
          <Button variant="secondary" size="sm" onClick={() => setLocale(locale === 'en' ? 'es' : 'en')} aria-label={t.prefs.switchLanguageLabel}>
            {t.prefs.switchLanguage}
          </Button>
          <Button size="sm" onClick={() => navigate(ROUTES.book.path)}>{t.cta.book}</Button>
        </div>
      </div>
    </header>
  );
}
