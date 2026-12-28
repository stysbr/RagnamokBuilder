import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AdminApp } from './AdminApp';
import type { AdminBootData } from './types';
import './admin.css';

const rootEl = document.getElementById('ragnamox-admin-root');

if (rootEl) {
  const raw = rootEl.getAttribute('data-boot');
  if (raw) {
    const bootData = JSON.parse(raw) as AdminBootData;
    createRoot(rootEl).render(
      <StrictMode>
        <AdminApp bootData={bootData} />
      </StrictMode>,
    );
  }
}
