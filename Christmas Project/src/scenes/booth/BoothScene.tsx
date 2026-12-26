import { Fragment, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { site } from '@/config/site';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { playSfx, preloadSfx } from '@/lib/sfx';

import { drawAmbient, drawFrame, FRAME_COUNT, featherBand, type Frame, FrameSequence, frameAt, frameRect, pickFrameSet, restFrame } from './lib/frames';
import './booth.css';
import { track } from '@/lib/track';

const SHUTTER = '/assets/audio/shutter.m4a';
/** The first bright frame of the flash. */
const FLASH_FRAME = 226.5;

gsap.registerPlugin(ScrollTrigger);

type Props = {
  /** The tree's entrance has landed: start loading the film (never during the preloader). */
  enabled: boolean;
  /** The film is on screen (curtains open). The page's snow steps aside while it plays. */
  onFilmChange: (film: boolean) => void;
};

/**
 * Where each beat sits in the scene's scroll before the tail (0 = scene reaches the top,
 * 1 = the film's last frame). The scene is pinned for its whole length.
 */
const BEATS = {
  copy: [0.02, 0.26],
  copyOut: [0.29, 0.36],
  open: [0.32, 0.54],
  /** Starts once the curtains are fully open, so the two never share a frame's work. */
  film: [0.56, 1],
  /** The last line, over the film: words arrive from the first, the line leaves (out) a while after. */
  inside: [0.575, [0.76, 0.81]],
} as const;

/**
 * After the flash the scene stays pinned for this much more scroll (screen heights), a
 * hold on the photo being taken before the colour sweep takes it away. booth.css adds the same 45svh.
 */
const TAIL = 0.45;

/** A line split into words, each in its own mask (the reveal lifts them out one by one). */
function words(line: string) {
  return line.split(' ').map((word, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="booth__word">
        <span>{word}</span>
      </span>
    </Fragment>
  ));
}

/** For reduced motion: one still from the moment they pose together. */
const STILL_FRAME = 186;

/** Film position changes slower than this (frames per tick) count as the scroll having stopped. */
const STILL_SPEED = 0.004;
/** How long the scroll is still before the film settles onto a whole, sharp frame. */
const REST_AFTER_MS = 140;
/** Per 60fps tick: how much of the gap to the scroll position the film closes while moving, and while settling. */
const FOLLOW = 0.32;
const SETTLE = 0.12;
/** Frames per tick above which the film shows whole frames rather than blending neighbours. */
const BLEND_BELOW_SPEED = 0.9;

/**
 * Scene 2: the photo booth. Copy on closed velvet curtains, the curtains draw back, then
 * the booth film plays in step with the scroll and ends on the camera's flash.
 */
export function BoothScene({ enabled, onFilmChange }: Props) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ambient = useRef<HTMLCanvasElement>(null);
  const sequence = useRef<FrameSequence | null>(null);
  /** The film frame (fractional) the scroll position asks for. */
  const position = useRef(0);
  const shutterArmed = useRef(true);
  useEffect(() => preloadSfx(SHUTTER), []);
  const reduced = useReducedMotion();
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const filmChange = useRef(onFilmChange);
  filmChange.current = onFilmChange;

  // Canvas drawing, on GSAP's ticker (the same frame Lenis and the scrub advance in).
  // While the scroll moves, the film follows it and blends the two frames either side;
  // once it stops, it eases onto the nearest sharp whole frame.
  useEffect(() => {
    const element = canvas.current!;
    const ctx = element.getContext('2d')!;
    const glow = ambient.current!.getContext('2d')!;
    let drawnBase: Frame | null = null;
    let drawnNext: Frame | null = null;
    let drawnBlend = -1;
    let shown = reduced ? STILL_FRAME : position.current;
    let lastTarget = shown;
    let stillFor = 0;

    // Each frame is drawn once into one of two screen-sized layers; a paint then only
    // composites layers. (Drawing a full-size frame costs a texture upload, so blending
    // two frames straight from their images would pay that twice on every paint.)
    const layers = [document.createElement('canvas'), document.createElement('canvas')];
    const layerFrames: (Frame | null)[] = [null, null];
    const layerOf = (image: Frame, keep: Frame | null) => {
      let slot = layerFrames.indexOf(image);
      if (slot < 0) {
        slot = layerFrames[0] === keep ? 1 : 0;
        const layer = layers[slot].getContext('2d')!;
        layer.clearRect(0, 0, element.width, element.height);
        drawFrame(layer, image);
        layerFrames[slot] = image;
      }
      return layers[slot];
    };

    const paint = (frame: number, speed = 0) => {
      const frames = sequence.current;
      if (!frames) return;
      // Blend steps of 1/48 are finer than the eye can tell apart, and spare identical redraws.
      // A fast scroll shows whole frames: a blend would not be seen there.
      const blending = speed < BLEND_BELOW_SPEED;
      let index = blending ? Math.floor(frame) : Math.round(frame);
      let blend = blending ? Math.round((frame - index) * 48) / 48 : 0;
      if (blend === 1) [index, blend] = [index + 1, 0];
      const base = frames.nearest(index);
      if (!base) return;
      const next = blend ? frames.nearest(Math.min(index + 1, FRAME_COUNT - 1)) : null;
      if (!next || next === base) blend = 0;
      if (base === drawnBase && (blend ? next : null) === drawnNext && blend === drawnBlend) return;
      const baseChanged = base !== drawnBase;
      drawnBase = base;
      drawnNext = blend ? next : null;
      drawnBlend = blend;
      ctx.clearRect(0, 0, element.width, element.height);
      ctx.drawImage(layerOf(base, drawnNext), 0, 0);
      if (blend && next) {
        ctx.globalAlpha = blend;
        ctx.drawImage(layerOf(next, base), 0, 0);
        ctx.globalAlpha = 1;
      }
      const rect = frameRect(element.width, element.height, base.naturalWidth, base.naturalHeight);
      if (rect.banded) {
        featherBand(ctx, rect.y, rect.height);
        if (baseChanged) drawAmbient(glow, base);
      }
      element.parentElement!.toggleAttribute('data-banded', rect.banded);
    };

    const tick = (_time: number, deltaMs: number) => {
      // The colour sweep is carrying the stage off (or back): hold the picture still, as
      // repainting it under the sweep's moving curved edge costs frames. It catches up after.
      if (root.current?.dataset.sweep) return;
      const target = position.current;
      stillFor = Math.abs(target - lastTarget) < STILL_SPEED ? stillFor + deltaMs : 0;
      lastTarget = target;
      const resting = stillFor > REST_AFTER_MS;
      const goal = resting ? restFrame(target) : target;
      const follow = 1 - Math.pow(1 - (resting ? SETTLE : FOLLOW), deltaMs / (1000 / 60));
      const before = shown;
      shown += (goal - shown) * follow;
      // At the film's start the curtains take over: arrive at once, so no film frames are
      // still being drawn while they move.
      if (Math.abs(goal - shown) < 0.004 || target === 0) shown = goal;
      paint(shown, Math.abs(shown - before));
    };

    const repaint = () => {
      drawnBase = null;
      paint(shown);
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(element.clientWidth * ratio);
      const h = Math.round(element.clientHeight * ratio);
      // Phones send resizes as their browser bars slide; setting a canvas's size clears it
      // (a flash of the background) even when the size is the same. Only a real change redraws.
      if (w === element.width && h === element.height && layers[0].width === w) return;
      element.width = w;
      element.height = h;
      ctx.imageSmoothingQuality = 'high';
      for (const layer of layers) {
        layer.width = element.width;
        layer.height = element.height;
        layer.getContext('2d')!.imageSmoothingQuality = 'high';
      }
      layerFrames.fill(null);
      repaint();
    };

    sequence.current = new FrameSequence(pickFrameSet(), (index) => {
      // A closer frame than the one on screen has arrived.
      if (Math.abs(index - shown) < 3) repaint();
    });
    if (enabledRef.current) sequence.current.load();
    if (!reduced) gsap.ticker.add(tick);

    resize();
    window.addEventListener('resize', resize);
    return () => {
      gsap.ticker.remove(tick);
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
    // The beats share the scroll before the tail.
    const span = 1 - (TAIL * window.innerHeight) / Math.max(scene.offsetHeight - window.innerHeight, 1);
    const at = (beat: number) => beat * span;

    // The cloth answers the scroll: the hems lag behind the movement (more the faster it is)
    // and, once it stops, spring back with a soft wobble, like heavy fabric on a rod.
    const [leftFabric, rightFabric] = gsap.utils.toArray<HTMLElement>('.booth__fabric', scene);
    const ease = 'elastic.out(1, 0.32)';
    const leftSkew = gsap.quickTo(leftFabric, 'skewX', { duration: 1.6, ease });
    const rightSkew = gsap.quickTo(rightFabric, 'skewX', { duration: 1.6, ease });
    let rest = 0;
    const lean = (angle: number) => {
      // Moving down, the left panel draws left: its hem trails to the right (and the right's to the left).
      leftSkew(angle);
      rightSkew(-angle);
    };
    const swing = (velocity: number) => {
      lean(gsap.utils.clamp(-2.4, 2.4, velocity / 900));
      window.clearTimeout(rest);
      rest = window.setTimeout(() => lean(0), 140);
    };

    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: scene,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
          onUpdate: (self) => {
            swing(self.getVelocity());
            // Off once the scene is over (the sweep takes it away), so the snow comes back.
            const now = self.progress > at(BEATS.open[0] + 0.04) && self.progress < 1;
            if (now !== showingFilm) {
              filmChange.current((showingFilm = now));
              scene.querySelector('.booth__pin')!.toggleAttribute('data-film', now);
            }
          },
        },
      });

      // Each word rises out of its own mask, from a soft blur into focus, a beat after the one before.
      const reveal = (line: HTMLElement, start: number, duration: number) => {
        const inner = line.querySelectorAll('.booth__word > span');
        const each = duration / (inner.length + 2);
        timeline.fromTo(
          inner,
          { yPercent: 110, rotation: 4, opacity: 0, filter: 'blur(8px)' },
          { yPercent: 0, rotation: 0, opacity: 1, filter: 'blur(0px)', duration: each * 3, ease: 'power3.out', stagger: each },
          start,
        );
      };

      const [copyStart, copyEnd] = BEATS.copy;
      const lines = gsap.utils.toArray<HTMLElement>('.booth__copy [data-line]', scene);
      const step = (copyEnd - copyStart - 0.03) / lines.length;
      // The label opens out into its spacing as it fades in.
      timeline.fromTo('.booth__eyebrow', { opacity: 0, letterSpacing: '0.7em', filter: 'blur(4px)' }, { opacity: 1, letterSpacing: '0.34em', filter: 'blur(0px)', duration: 0.05, ease: 'power2.out' }, copyStart);
      lines.forEach((line, i) => reveal(line, copyStart + 0.03 + i * step, step));

      // The curtain copy drifts up and out of focus as the curtains begin to part.
      timeline.to('.booth__copy', { opacity: 0, y: -50, filter: 'blur(10px)', duration: BEATS.copyOut[1] - BEATS.copyOut[0], ease: 'power1.in' }, BEATS.copyOut[0]);

      // Inside the booth: the sentence's last line, over the film's first frames, then away.
      const [insideIn, insideOut] = BEATS.inside;
      timeline.fromTo('.booth__inside', { opacity: 0 }, { opacity: 1, duration: 0.02 }, insideIn);
      gsap.utils.toArray<HTMLElement>('.booth__inside [data-line]', scene).forEach((line, i) => reveal(line, insideIn + i * 0.045, 0.06));
      timeline.to('.booth__inside', { opacity: 0, y: -30, filter: 'blur(10px)', duration: insideOut[1] - insideOut[0], ease: 'power1.in' }, insideOut[0]);

      const [openStart, openEnd] = BEATS.open;
      const open = openEnd - openStart;
      // Panels gather (their folds bunch up) and draw off to the sides (their hems trailing, see
      // swing below), the valance rises,
      // and the booth comes up out of the dark. The film itself is never scaled.
      timeline
        .to('.booth__curtain--left', { scaleX: 0.5, xPercent: -105, duration: open, ease: 'power2.inOut' }, openStart)
        .to('.booth__curtain--right', { scaleX: 0.5, xPercent: 105, duration: open, ease: 'power2.inOut' }, openStart)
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
            const was = position.current;
            position.current = frameAt(film.progress);
            // The camera fires: a soft shutter as the film crosses into the flash (scrolling
            // forward). Re-armed only once she has gone back a little, so a jiggle never repeats it.
            if (was < FLASH_FRAME && position.current >= FLASH_FRAME && shutterArmed.current) {
              shutterArmed.current = false;
              playSfx(SHUTTER, 0.75);
              track('booth_photo_flash', undefined, true);
            } else if (position.current < FLASH_FRAME - 8) shutterArmed.current = true;
          },
        },
        BEATS.film[0],
      );
      // The tail: the beats above end at 1; the scene's remaining scroll holds the last frame.
      timeline.set({}, {}, 1 / span);
    }, scene);

    return () => {
      window.clearTimeout(rest);
      gsap.killTweensOf([leftFabric, rightFabric]);
      gsap.set([leftFabric, rightFabric], { clearProps: 'transform' });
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
          <div className="booth__curtain booth__curtain--left">
            <div className="booth__fabric" />
          </div>
          <div className="booth__curtain booth__curtain--right">
            <div className="booth__fabric" />
          </div>
          <div className="booth__valance" />
          <div className="booth__spotlight" />
        </div>

        <div className="booth__copy">
          <p className="booth__eyebrow">{site.booth.eyebrow}</p>
          <h2 id="booth-copy">
            {site.booth.lines.map((line) => (
              <span key={line} data-line>
                {words(line)}
              </span>
            ))}
          </h2>
        </div>

        {/* The sentence ends inside the booth: over the film, once the curtains are open. */}
        <p className="booth__inside">
          {site.booth.inside.map((line) => (
            <span key={line} data-line>
              {words(line)}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
