import { lazy, Suspense, useEffect, useState } from 'react';
import { Route, Routes, useHref, useNavigate } from 'react-router';
import { RouterProvider } from 'react-aria-components';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { SiteHeader } from '../layout/SiteHeader.tsx';
import { SiteFooter } from '../layout/SiteFooter.tsx';
import { HomePage } from '../pages/home/HomePage.tsx';
import { PlaceholderPage } from '../pages/PlaceholderPage.tsx';
// The studio pulls in the heavier ArkansDS overlays (Select, Dialog, Toast): load it only on /design.
const BookPage = lazy(() => import('../pages/book/BookPage.tsx').then((m) => ({ default: m.BookPage })));
const StudioPage = lazy(() => import('../studio/StudioPage.tsx').then((m) => ({ default: m.StudioPage })));
import { ROUTES } from './routes.ts';
import { applySkdTheme, storedColorScheme, type ColorSchemeChoice } from './theme.ts';
import s from './App.module.css';

export function App() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [colorScheme, setColorScheme] = useState<ColorSchemeChoice>(storedColorScheme);
  useEffect(() => applySkdTheme(colorScheme), [colorScheme]);

  return (
    // ArkansDS Link is a React Aria Link: RouterProvider turns its hrefs into client-side navigation.
    <RouterProvider navigate={navigate} useHref={useHref}>
      <a href="#main" className={s.skip}>{t.skipLink}</a>
      <SiteHeader colorScheme={colorScheme} onColorScheme={setColorScheme} />
      <main id="main" tabIndex={-1} className={s.main}>
        <Routes>
          <Route index element={<HomePage />} />
          <Route path={ROUTES.designer.path} element={<Suspense fallback={null}><StudioPage /></Suspense>} />
          <Route path={ROUTES.book.path} element={<Suspense fallback={null}><BookPage /></Suspense>} />
          {Object.values(ROUTES).filter((r) => r !== ROUTES.designer && r !== ROUTES.book).map((r) => <Route key={r.path} path={r.path} element={<PlaceholderPage route={r} />} />)}
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <SiteFooter />
    </RouterProvider>
  );
}
