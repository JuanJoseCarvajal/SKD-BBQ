import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import '@arkansds/tokens/themes.css';
import '@arkansds/tokens/fonts.css';
import '@arkansds/react/styles.css';
import './app/global.css';
import { I18nProvider } from './i18n/I18nProvider.tsx';
import { App } from './app/App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <I18nProvider>
        <App />
      </I18nProvider>
    </BrowserRouter>
  </StrictMode>,
);
