import gsap from 'gsap';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { playHeadlineEntrance } from './components/Headline';

/**
 * The scene's entrance, called by the preloader's timeline as the last panels uncover it.
 * Choreographed like the sticker experiment's hero, on the same offsets from its reveal:
 *  +0     the tree rises into place (the original's tape: y from below, back.out(1.5), 1.3s)
 *  +0.56  the headline's letters pop out of their masks
 *  +0.81  the small copy around it (eyebrow, side panels, caption, light bar) rises in,
 *         like the original's corner note
 * Until then nothing in the scene moves, so the sweep is the only thing on screen that does.
 * Driven by GSAP straight on the DOM (no React render mid-sweep). Resolves when everything
 * has landed, so continuous effects (wind, twinkle, snow) start after it.
 */
export function revealTreeScene(): Promise<void> {
  const scene = document.querySelector<HTMLElement>('.tree-scene');
  if (!scene) return Promise.resolve();
  const tree = scene.querySelector<HTMLElement>('.tree-column');
  const copy = scene.querySelectorAll<HTMLElement>('[data-reveal]');

  if (prefersReducedMotion()) {
    gsap.set(tree, { y: 0 });
    gsap.set(copy, { opacity: 1, y: 0 });
    return playHeadlineEntrance();
  }

  const entrance = gsap.timeline();
  entrance
    // force3D keeps the tree on its own GPU layer for the whole move (no re-draw as it lands).
    .fromTo(tree, { y: '14vh' }, { y: 0, duration: 1.3, ease: 'back.out(1.5)', force3D: true }, 0)
    .fromTo(copy, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.06 }, 0.81);

  const landed = new Promise<void>((resolve) => entrance.eventCallback('onComplete', () => resolve()));
  return Promise.all([landed, playHeadlineEntrance(0.56)]).then(() => undefined);
}
