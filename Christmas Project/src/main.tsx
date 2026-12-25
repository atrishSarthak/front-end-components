import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Experience } from '@/app/Experience';
import '@/styles/fonts';
import '@/styles/tokens.css';
import '@/styles/base.css';

// The experience always starts at its beginning (scene 1), never at the scroll position of
// the last visit. Instant, not smooth (html has scroll-behavior: smooth, which would turn
// this into an animation the boot's scroll lock cuts short). On leaving too, so the
// position the browser saves for a reload is the top.
const toTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
toTop();
window.addEventListener('pagehide', toTop);
window.addEventListener('beforeunload', toTop);
// Browsers may still apply a saved position once the page has loaded.
window.addEventListener('load', () => requestAnimationFrame(toTop), { once: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Experience />
  </StrictMode>,
);
