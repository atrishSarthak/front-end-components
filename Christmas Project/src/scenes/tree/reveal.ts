import gsap from 'gsap';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { playHeadlineEntrance } from './components/Headline';

/**
 * The tree's entrance, called by the preloader's timeline as the sweep uncovers the scene.
 * Driven by GSAP straight on the DOM, so it costs no React render mid-sweep.
 *  - small copy ([data-reveal]) rises 12px and fades in over 0.7s
 *  - the headline's letters pop out of their masks 0.56s later, the same offset the
 *    sticker experiment used between its reveal and its title
 * Resolves when the entrance has finished, so heavy continuous effects can start after it.
 */
export function revealTreeScene(): Promise<void> {
  const targets = document.querySelectorAll<HTMLElement>('.tree-scene [data-reveal]');
  if (prefersReducedMotion()) gsap.set(targets, { opacity: 1, y: 0 });
  else gsap.fromTo(targets, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' });
  return playHeadlineEntrance(0.56);
}
