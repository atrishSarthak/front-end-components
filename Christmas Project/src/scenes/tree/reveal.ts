import gsap from 'gsap';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';

/**
 * The tree's entrance: the heading block rises 12px and fades in over 0.7s (jollybox's own entrance).
 * Driven by GSAP straight on the DOM, so it costs no React render while the preloader sweeps.
 */
export function revealTreeScene() {
  const targets = document.querySelectorAll<HTMLElement>('.tree-scene [data-reveal]');
  if (prefersReducedMotion()) {
    gsap.set(targets, { opacity: 1, y: 0 });
    return;
  }
  gsap.fromTo(targets, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' });
}
