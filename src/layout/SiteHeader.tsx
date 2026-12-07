import { useEffect, useRef } from 'react';
import { Link as RouterLink } from 'react-router';
import { Button, Icon, Link, LinkButton, Tooltip } from '@arkansds/react';
import { Moon, Sun } from 'lucide-react';
import type { ColorSchemeChoice } from '../app/theme.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { ROUTES } from '../app/routes.ts';
import logo from '../assets/skd-logo.svg';
import s from './SiteHeader.module.css';

/** Site header. English only for now (the Spanish dictionary is kept in sync for later); light or dark from here. */
export function SiteHeader({ colorScheme, onColorScheme }: { colorScheme: ColorSchemeChoice; onColorScheme: (c: ColorSchemeChoice) => void }) {
  const { t } = useI18n();
  const dark = colorScheme === 'dark';
  const themeLabel = dark ? t.prefs.theme.toLight : t.prefs.theme.toDark;
  // Publishes the sticky header's height as --skd-header-h, so full-screen pages (home, studio) fit below it.
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty('--skd-header-h', `${el.getBoundingClientRect().height}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const primaryNav = [ROUTES.designer, ROUTES.projects, ROUTES.layouts, ROUTES.howItWorks];
  return (
    <header ref={ref} className={s.header}>
      <div className={s.inner}>
        <RouterLink to="/" className={s.logoLink} aria-label={`${t.brand}, home`}>
          <img src={logo} alt="" className={s.logo} width={56} height={52} />
          <span className={s.wordmark}>Summer Kitchen Design</span>
        </RouterLink>
        <nav aria-label={t.nav.label} className={s.nav}>
          <ul className={s.navList}>
            {primaryNav.map((r) => (
              <li key={r.path}><Link href={r.path} variant="standalone">{r.label(t)}</Link></li>
            ))}
          </ul>
        </nav>
        <div className={s.actions}>
          <Link href={ROUTES.myProject.path} variant="standalone">{t.cta.myProject}</Link>
          <Tooltip content={themeLabel}>
            <Button variant="secondary" size="sm" aria-label={themeLabel} onClick={() => onColorScheme(dark ? 'light' : 'dark')}>
              <Icon icon={dark ? Sun : Moon} size="sm" />
            </Button>
          </Tooltip>
          <LinkButton size="sm" href={ROUTES.book.path}>{t.cta.book}</LinkButton>
        </div>
      </div>
    </header>
  );
}
