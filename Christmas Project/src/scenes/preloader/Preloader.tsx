import { useLayoutEffect, useRef } from 'react';
import { site } from '@/config/site';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { preloadFonts, preloadImage } from '@/lib/preload';
import { STRIP_COUNT } from './sticker';
import { buildIntro } from './timeline';
import './preloader.css';

/**
 * Panels that sweep up after the sticker, top to bottom. The first is the green sticker
 * sheet; like the original, the one light band comes early and the colours deepen
 * towards the end. The last is the hero's own backdrop, so the reveal has no seam.
 */
type SweepPanel = { color: string; glow?: string };

const SWEEP_PANELS: SweepPanel[] = [
  // Glows use the shared --backdrop-size, so they line up exactly with the
  // first-paint cover (index.html) and with the page backdrop underneath.
  { color: 'var(--color-green-deep)', glow: 'var(--bg-backdrop-green) 0 0 / var(--backdrop-size) no-repeat' },
  { color: 'var(--color-ivory)' },
  { color: 'var(--color-gold)' },
  { color: 'var(--color-red)' },
  { color: 'var(--color-green)' },
  { color: 'var(--color-burgundy)' },
  { color: 'var(--color-red-deep)', glow: 'var(--bg-backdrop) 0 0 / var(--backdrop-size) no-repeat' },
];

type Props = {
  /** Resolves when the scene behind the preloader can be shown. */
  sceneReady: Promise<void>;
  /** The sweep is uncovering the scene: start its entrance. */
  onReveal: () => void;
  /** The last panel has left the screen (the preloader is now hidden, as in the original). Unmounting can wait. */
  onDone?: () => void;
};

export function Preloader({ sceneReady, onReveal, onDone }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const sticker = useRef<HTMLDivElement>(null);
  // Keep the latest callbacks without rebuilding the timeline.
  const hooks = useRef({ sceneReady, onReveal, onDone });
  hooks.current = { sceneReady, onReveal, onDone };

  useLayoutEffect(() => {
    const element = root.current!;
    let cancelled = false;
    // Our sheet is painted from here on; the static first-paint cover in index.html can go.
    document.getElementById('boot-cover')?.remove();

    if (prefersReducedMotion()) {
      // No peel or sweep: show the sticker flat, then fade out once ready.
      element.dataset.reduced = 'true';
      hooks.current.sceneReady.then(() => {
        if (cancelled) return;
        hooks.current.onReveal();
        element.classList.add('is-leaving');
        window.setTimeout(() => !cancelled && hooks.current.onDone?.(), 450);
      });
      return () => void (cancelled = true);
    }

    const strips = Array.from(sticker.current!.querySelectorAll<HTMLElement>('.strip'));
    const panels = Array.from(element.querySelectorAll<HTMLElement>('.panel'));
    const intro = buildIntro(
      { box: box.current!, sticker: sticker.current!, strips, panels },
      {
        beforeSweep: () => hooks.current.sceneReady,
        onReveal: () => hooks.current.onReveal(),
        onDone: () => {
          // As in the original: just hide it. Removing the DOM or unlocking scroll here would
          // land layout work on the same frames as the hero's entrance.
          element.style.display = 'none';
          hooks.current.onDone?.();
        },
      },
    );

    // As in the original: start once the logo and fonts are in.
    Promise.all([preloadImage(site.logo.src), preloadFonts(['400 14px "DM Sans"', '400 24px "Playfair Display"'])]).then(() => {
      if (!cancelled) intro.play();
    });

    return () => {
      cancelled = true;
      intro.kill();
    };
  }, []);

  return (
    <div ref={root} className="preloader" role="status" aria-live="polite">
      <span className="visually-hidden">Loading. {site.logo.alt}</span>
      {SWEEP_PANELS.map(({ color, glow }, index) => (
        <div
          key={index}
          className={`panel curve-bottom${index === 0 ? ' sheet' : ''}`}
          style={{ zIndex: SWEEP_PANELS.length - index, background: color }}
        >
          {/* Stays put while its panel slides (see timeline.ts): only the curved edge moves. */}
          {glow && <div className="panel-glow" style={{ background: glow }} />}
          {index === 0 && (
            <div ref={box} className="sticker-box" aria-hidden="true">
              <div ref={sticker} className="sticker" style={{ ['--logo' as string]: `url(${site.logo.src})` }}>
                {Array.from({ length: STRIP_COUNT }, (_, strip) => (
                  <div key={strip} className="strip" style={{ ['--i' as string]: strip }}>
                    <div className="ink" />
                    <div className="shine" />
                    <div className="back" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
