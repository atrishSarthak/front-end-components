import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Experience } from '@/app/Experience';
import '@/styles/fonts';
import '@/styles/tokens.css';
import '@/styles/base.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Experience />
  </StrictMode>,
);
