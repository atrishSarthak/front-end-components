import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Experience } from '@/app/Experience';
import '@/styles/fonts';
import '@/styles/tokens.css';
import '@/styles/base.css';

// The experience always starts at its beginning, never at the scroll position of the last visit.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Experience />
  </StrictMode>,
);
