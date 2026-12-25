import gsap from 'gsap';
import { SWEEP_DELAYS, SWEEP_DURATION } from '@/scenes/preloader';

/**
 * The preloader's colour sweep as a paused timeline, with `sheet` as its first panel:
 * the sheet peels up with the curved edge (deepening as it lifts, via --sweep-curve; the
 * sheet's CSS supplies the mask) and `panels` follow in the preloader's order and timing.
 * Whatever is underneath is uncovered last.
 */
export function sweepTimeline(sheet: HTMLElement, panels: HTMLElement[], vars: gsap.TimelineVars = {}) {
  const ease = 'power3.inOut';
  const sweep = gsap.timeline({ paused: true, ...vars });
  sweep
    .fromTo(sheet, { yPercent: 0 }, { yPercent: -100, duration: SWEEP_DURATION, ease, immediateRender: false }, 0)
    .fromTo(sheet, { '--sweep-curve': '0px' }, { '--sweep-curve': () => `${window.innerWidth * 0.10336}px`, duration: SWEEP_DURATION * 0.45, ease: 'power2.out', immediateRender: false }, 0);

  panels.forEach((panel, i) => {
    const index = i + 1;
    const at = SWEEP_DELAYS[index];
    const motion = { duration: SWEEP_DURATION + index * 0.019, ease, immediateRender: false };
    sweep.fromTo(panel, { yPercent: 0 }, { yPercent: -100, ...motion }, at);
    // A glow moves the other way in step, so it stays put on screen (as in the preloader).
    const glow = panel.querySelector<HTMLElement>('.scene-sweep__glow');
    if (glow) sweep.fromTo(glow, { yPercent: 0 }, { yPercent: 100, ...motion }, at);
  });
  return sweep;
}
