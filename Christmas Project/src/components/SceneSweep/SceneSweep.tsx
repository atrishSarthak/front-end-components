import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { SWEEP_DELAYS, SWEEP_DURATION, SWEEP_PANELS } from '@/scenes/preloader';
import './sceneSweep.css';

gsap.registerPlugin(ScrollTrigger);

/**
 * Scroll (in screen heights) for the panels to rise and cover the screen, to rest there a
 * moment, and to carry on up and uncover the next scene. gift.css sizes its scene to match.
 */
export const SWEEP_SCROLL = { rise: 1.3, hold: 0.2, leave: 1.3 } as const;

type Props = {
  /** The scene being left: the panels have covered the screen as its end reaches the bottom. */
  from: string;
  /**
   * The scene being entered. It is tucked under the last screen of `from` (its CSS does
   * that for [data-sweep]) and stays hidden until the panels cover the screen, so the
   * hand-over needs no scroll of its own; the panels then uncover it, pinned at the top.
   */
  to: string;
};

/**
 * The preloader's colour sweep, played by the scroll between two scenes. The panels rise
 * from below, deepest colour first, until the green sheet covers the screen; then they
 * carry on up in the preloader's own order, uncovering the next scene. Scrolling back
 * plays it in reverse.
 */
export function SceneSweep({ from, to }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const element = root.current!;
    // Looked up on the page: inside the context below, a selector would only search the sweep.
    const fromScene = document.querySelector<HTMLElement>(from);
    const toScene = document.querySelector<HTMLElement>(to);
    if (!fromScene || !toScene) return;
    const cover = (covered: boolean) => (toScene.dataset.sweep = covered ? 'shown' : 'hidden');
    cover(false);
    const panels = gsap.utils.toArray<HTMLElement>('.scene-sweep__panel', element);
    const height = () => window.innerHeight;
    // The preloader's sweep, its seconds rescaled to this scroll.
    const span = SWEEP_DELAYS[SWEEP_DELAYS.length - 1] + SWEEP_DURATION + (panels.length - 1) * 0.019;
    const leaveAt = SWEEP_SCROLL.rise + SWEEP_SCROLL.hold;
    const total = leaveAt + SWEEP_SCROLL.leave;

    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({
        defaults: { ease: 'power3.inOut' },
        scrollTrigger: {
          trigger: fromScene,
          start: () => `bottom-=${height() * SWEEP_SCROLL.rise} bottom`,
          endTrigger: toScene,
          end: () => `top+=${height() * (SWEEP_SCROLL.hold + SWEEP_SCROLL.leave)} top`,
          scrub: 1,
          invalidateOnRefresh: true,
        },
        // Off screen (before and after), the panels are not drawn at all.
        onUpdate: () => {
          const progress = timeline.progress();
          element.toggleAttribute('data-active', progress > 0 && progress < 1);
          // Swap scenes only behind a full cover (the panels follow this same progress).
          cover(progress * total >= SWEEP_SCROLL.rise);
        },
      });

      panels.forEach((panel, index) => {
        const duration = (SWEEP_DURATION + index * 0.019) / span;
        // Rising: the last panel arrives first, the green sheet (on top) last.
        const riseDelay = SWEEP_DELAYS[panels.length - 1 - index] / span;
        timeline.fromTo(
          panel,
          { y: () => panel.offsetHeight },
          { y: 0, duration: duration * SWEEP_SCROLL.rise, immediateRender: true },
          riseDelay * SWEEP_SCROLL.rise,
        );
        // Leaving: exactly the preloader's order and stagger.
        const at = leaveAt + (SWEEP_DELAYS[index] / span) * SWEEP_SCROLL.leave;
        const motion = { duration: duration * SWEEP_SCROLL.leave };
        timeline.to(panel, { y: () => -panel.offsetHeight, ...motion }, at);
        // As in the preloader: a glow moves the other way in step, so it stays put on screen.
        const glow = panel.querySelector<HTMLElement>('.scene-sweep__glow');
        if (glow) timeline.to(glow, { y: () => panel.offsetHeight, ...motion }, at);
      });
      // The rise and leave are each scaled to their share; pad to the full length.
      timeline.set({}, {}, total);
    }, element);

    return () => {
      ctx.revert();
      delete toScene.dataset.sweep;
    };
  }, [from, to, reduced]);

  if (reduced) return null;

  return (
    <div ref={root} className="scene-sweep" aria-hidden="true">
      {SWEEP_PANELS.map(({ color, glow }, index) => (
        <div key={index} className="scene-sweep__panel" style={{ zIndex: SWEEP_PANELS.length - index, background: color }}>
          {glow && <div className="scene-sweep__glow" style={{ background: glow }} />}
        </div>
      ))}
    </div>
  );
}
