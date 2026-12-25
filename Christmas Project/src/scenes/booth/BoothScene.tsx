import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { site } from '@/config/site';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { drawAmbient, drawFrame, featherBand, type Frame, FrameSequence, frameAt, pickFrameSet } from './lib/frames';
import './booth.css';

gsap.registerPlugin(ScrollTrigger);

type Props = {
  /** The tree's entrance has landed: start loading the film (never during the preloader). */
  enabled: boolean;
  /** The film is on screen (curtains open). The page's snow steps aside while it plays. */
  onFilmChange: (film: boolean) => void;
};

/**
 * Where each beat sits in the scene's scroll (0 = scene reaches the top, 1 = its end).
 * The scene is pinned for its whole length, so these are fractions of the scroll budget.
 */
const BEATS = {
  copy: [0.02, 0.26],
  copyOut: [0.29, 0.36],
  open: [0.32, 0.54],
  /** Starts once the curtains are fully open, so the two never share a frame's work. */
  film: [0.56, 1],
} as const;

/** For reduced motion: one still from the moment they pose together. */
const STILL_FRAME = 186;

/**
 * Scene 2: the photo booth. Copy on closed velvet curtains, the curtains draw back, then
 * the booth film plays in step with the scroll and ends on the camera's flash.
 */
export function BoothScene({ enabled, onFilmChange }: Props) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ambient = useRef<HTMLCanvasElement>(null);
  const sequence = useRef<FrameSequence | null>(null);
  const position = useRef(0);
  const draw = useRef(() => {});
  const reduced = useReducedMotion();
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const filmChange = useRef(onFilmChange);
  filmChange.current = onFilmChange;

  // Canvas drawing: always one whole frame, the nearest to the scroll position.
  useEffect(() => {
    const element = canvas.current!;
    const ctx = element.getContext('2d')!;
    const glow = ambient.current!.getContext('2d')!;
    let drawn: Frame | null = null;

    const render = () => {
      const frames = sequence.current;
      const index = reduced ? STILL_FRAME : Math.round(position.current);
      const base = frames?.nearest(index);
      if (!base || base === drawn) return;
      drawn = base;
      ctx.clearRect(0, 0, element.width, element.height);
      const rect = drawFrame(ctx, base);
      if (rect.banded) {
        featherBand(ctx, rect.y, rect.height);
        drawAmbient(glow, base);
      }
      element.parentElement!.toggleAttribute('data-banded', rect.banded);
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      element.width = Math.round(element.clientWidth * ratio);
      element.height = Math.round(element.clientHeight * ratio);
      ctx.imageSmoothingQuality = 'high';
      drawn = null;
      render();
    };

    sequence.current = new FrameSequence(pickFrameSet(), (index) => {
      // A closer frame than the one on screen has arrived.
      if (Math.abs(index - (reduced ? STILL_FRAME : position.current)) < 3) render();
    });
    draw.current = render;
    if (enabledRef.current) sequence.current.load();

    resize();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      sequence.current?.dispose();
    };
  }, [reduced]);

  useEffect(() => {
    if (enabled) sequence.current?.load();
  }, [enabled]);

  // The scroll choreography, scrubbed by the scene's scroll position.
  useEffect(() => {
    if (reduced) return;
    const scene = root.current!;
    const film = { progress: 0 };
    let showingFilm = false;

    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: scene,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
          onUpdate: (self) => {
            const now = self.progress > BEATS.open[0] + 0.04;
            if (now !== showingFilm) filmChange.current((showingFilm = now));
          },
        },
      });

      const [copyStart, copyEnd] = BEATS.copy;
      const lines = gsap.utils.toArray<HTMLElement>('.booth__copy [data-line]', scene);
      const step = (copyEnd - copyStart) / lines.length;
      lines.forEach((line, i) => {
        timeline.fromTo(line, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: step * 0.8, ease: 'power2.out' }, copyStart + i * step);
      });
      timeline.fromTo('.booth__eyebrow', { opacity: 0 }, { opacity: 1, duration: step * 0.6 }, copyStart);

      timeline.to('.booth__copy', { opacity: 0, y: -40, duration: BEATS.copyOut[1] - BEATS.copyOut[0], ease: 'power1.in' }, BEATS.copyOut[0]);

      const [openStart, openEnd] = BEATS.open;
      const open = openEnd - openStart;
      // Panels gather (their folds bunch up) and draw off to the sides, the valance rises,
      // and the booth comes up out of the dark. The film itself is never scaled.
      timeline
        .to('.booth__curtain--left', { scaleX: 0.18, xPercent: -105, duration: open, ease: 'power2.inOut' }, openStart)
        .to('.booth__curtain--right', { scaleX: 0.18, xPercent: 105, duration: open, ease: 'power2.inOut' }, openStart)
        .to('.booth__valance', { yPercent: -110, duration: open * 0.7, ease: 'power2.in' }, openStart + open * 0.3)
        .to('.booth__spotlight', { opacity: 0, duration: open * 0.5 }, openStart)
        .fromTo('.booth__shade', { opacity: 0.72 }, { opacity: 0, duration: open, ease: 'power1.out' }, openStart);

      timeline.fromTo(
        film,
        { progress: 0 },
        {
          progress: 1,
          duration: BEATS.film[1] - BEATS.film[0],
          onUpdate: () => {
            position.current = frameAt(film.progress);
            draw.current();
          },
        },
        BEATS.film[0],
      );
    }, scene);

    return () => {
      ctx.revert();
      if (showingFilm) filmChange.current(false);
    };
  }, [reduced]);

  // Layout above can settle after mount (fonts, the tree sizing itself): measure again.
  useEffect(() => {
    if (enabled) ScrollTrigger.refresh();
  }, [enabled]);

  return (
    <section ref={root} className="booth" data-static={reduced || undefined} aria-labelledby="booth-copy">
      <div className="booth__pin">
        <canvas ref={ambient} className="booth__ambient" width={27} height={48} aria-hidden="true" />
        <canvas ref={canvas} className="booth__film" role="img" aria-label={site.booth.filmAlt} />
        <div className="booth__shade" aria-hidden="true" />

        <div className="booth__curtains" aria-hidden="true">
          <div className="booth__curtain booth__curtain--left" />
          <div className="booth__curtain booth__curtain--right" />
          <div className="booth__valance" />
          <div className="booth__spotlight" />
        </div>

        <div className="booth__copy">
          <p className="booth__eyebrow">{site.booth.eyebrow}</p>
          <h2 id="booth-copy">
            {site.booth.lines.map((line, i) => (
              <span key={line} data-line className={i === site.booth.lines.length - 1 ? 'is-accent' : undefined}>
                {line}
              </span>
            ))}
          </h2>
        </div>
      </div>
    </section>
  );
}
