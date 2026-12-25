import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { SWEEP_DELAYS, SWEEP_DURATION, SWEEP_PANELS } from '@/scenes/preloader';
import './sceneSweep.css';

gsap.registerPlugin(ScrollTrigger);

type Props = {
  /** The scene being left. Its end reaching the bottom of the screen starts the sweep. */
  from: string;
  /** The element of `from` that peels away first (its CSS handles [data-sweep] on `from`). */
  sheet: string;
  /**
   * The scene being entered. Its CSS tucks it under the last screen of `from` (for
   * [data-sweep]) and below it, so the sweep only has to uncover it.
   */
  to: string;
};

/**
 * The preloader's colour sweep between two scenes, at the preloader's own speed. The
 * scene being left is the first sheet, as the green sticker sheet is in the preloader:
 * it peels up with the curved edge, the colour panels follow in the preloader's order,
 * and the last one uncovers the next scene. Scrolling back above the point plays it in
 * reverse and returns the scene.
 */
export function SceneSweep({ from, sheet, to }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const element = root.current!;
    // Looked up on the page: inside the context below, a selector would only search the sweep.
    const fromScene = document.querySelector<HTMLElement>(from);
    const toScene = document.querySelector<HTMLElement>(to);
    const sheetElement = fromScene?.querySelector<HTMLElement>(sheet);
    if (!fromScene || !toScene || !sheetElement) return;
    toScene.dataset.sweep = '';

    const ctx = gsap.context(() => {
      const panels = gsap.utils.toArray<HTMLElement>('.scene-sweep__panel', element);
      const ease = 'power3.inOut';
      const sweep = gsap.timeline({
        paused: true,
        onComplete: () => element.removeAttribute('data-active'),
        onReverseComplete: () => {
          // Back where it was: the scene's stage returns to the page.
          delete fromScene.dataset.sweep;
          gsap.set(sheetElement, { clearProps: 'top,transform,--sweep-curve' });
          element.removeAttribute('data-active');
        },
      });

      // The sheet: as the preloader's first panel. Its curve deepens as it lifts.
      sweep
        .to(sheetElement, { yPercent: -100, duration: SWEEP_DURATION, ease }, 0)
        .fromTo(sheetElement, { '--sweep-curve': '0px' }, { '--sweep-curve': () => `${window.innerWidth * 0.10336}px`, duration: SWEEP_DURATION * 0.45, ease: 'power2.out' }, 0);

      // The rest of the preloader's panels, its timings exactly.
      panels.forEach((panel, i) => {
        const index = i + 1;
        const at = SWEEP_DELAYS[index];
        const motion = { duration: SWEEP_DURATION + index * 0.019, ease };
        sweep.to(panel, { yPercent: -100, ...motion }, at);
        // A glow moves the other way in step, so it stays put on screen (as in the preloader).
        const glow = panel.querySelector<HTMLElement>('.scene-sweep__glow');
        if (glow) sweep.to(glow, { yPercent: 100, ...motion }, at);
      });

      ScrollTrigger.create({
        trigger: fromScene,
        start: 'bottom bottom',
        endTrigger: toScene,
        end: 'bottom bottom',
        onEnter: () => {
          if (!fromScene.dataset.sweep) {
            // Hold the stage exactly where the scroll left it, then lift it from there.
            const top = sheetElement.getBoundingClientRect().top;
            fromScene.dataset.sweep = 'on';
            gsap.set(sheetElement, { top });
          }
          element.setAttribute('data-active', '');
          sweep.play();
        },
        onLeaveBack: () => {
          element.setAttribute('data-active', '');
          sweep.reverse();
        },
      });
    }, element);

    return () => {
      ctx.revert();
      delete fromScene.dataset.sweep;
      delete toScene.dataset.sweep;
    };
  }, [from, sheet, to, reduced]);

  if (reduced) return null;

  // The first of the preloader's panels is the sheet; here the scene itself plays that part.
  return (
    <div ref={root} className="scene-sweep" aria-hidden="true">
      {SWEEP_PANELS.slice(1).map(({ color, glow }, index) => (
        <div key={index} className="scene-sweep__panel" style={{ zIndex: SWEEP_PANELS.length - index, background: color }}>
          {glow && <div className="scene-sweep__glow" style={{ background: glow }} />}
        </div>
      ))}
    </div>
  );
}
