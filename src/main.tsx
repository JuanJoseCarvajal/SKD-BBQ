import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router';
import '@arkansds/tokens/themes/skd.css';
import '@arkansds/tokens/fonts.css';
import '@arkansds/react/styles.css';
import './app/global.css';
import { I18nProvider } from './i18n/I18nProvider.tsx';
import { App } from './app/App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Preview builds (VITE_PREVIEW=1) run inside a sandboxed frame without real URLs, so they route in memory. */}
    {import.meta.env.VITE_PREVIEW ? (
      <MemoryRouter><I18nProvider><App /></I18nProvider></MemoryRouter>
    ) : (
      <BrowserRouter><I18nProvider><App /></I18nProvider></BrowserRouter>
    )}
  </StrictMode>,
);
