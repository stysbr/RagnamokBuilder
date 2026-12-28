import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { GlobalStylesApp, type GlobalStylesBootData } from './GlobalStylesApp';
import './global-styles.css';

const rootEl = document.getElementById('ragnamox-global-styles-root');
if (rootEl) {
  const raw = rootEl.getAttribute('data-boot');
  if (raw) {
    const bootData = JSON.parse(raw) as GlobalStylesBootData;
    createRoot(rootEl).render(
      <StrictMode>
        <GlobalStylesApp bootData={bootData} />
      </StrictMode>,
    );
  }
}
