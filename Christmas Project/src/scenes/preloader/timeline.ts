import gsap from 'gsap';
import { drawSticker, initialPose, type StickerPose } from './sticker';

/** Seconds on the intro timeline. Values are the original experiment's. */
export const TIMING = {
  stickerIn: 1,
  stickerSettled: 3.24,
  sweep: 4.37,
  /** The original hero began animating in here (tape at 5.29). */
  reveal: 5.29,
  /** The last panel has left the screen. */
  done: 6.07,
} as const;

const SWEEP_DELAYS = [0, 0.099, 0.17, 0.285, 0.373, 0.434, 0.539];

type Elements = {
  box: HTMLElement;
  sticker: HTMLElement;
  strips: HTMLElement[];
  panels: HTMLElement[];
};

type Hooks = {
  /** Called just before the sweep. Return a promise to hold the sticker on screen until the scene behind is ready. */
  beforeSweep: () => Promise<void>;
  onReveal: () => void;
  onDone: () => void;
};

export function buildIntro({ box, sticker, strips, panels }: Elements, { beforeSweep, onReveal, onDone }: Hooks) {
  const pose: StickerPose = initialPose();
  const draw = () => drawSticker(pose, box, sticker, strips);
  const intro = gsap.timeline({ paused: true });
  draw();

  intro
    .call(() => gsap.ticker.add(draw), undefined, TIMING.stickerIn)
    .to(pose, { alpha: 1, duration: 0.26, ease: 'none' }, 1)
    .to(pose, { scale: 1, duration: 0.92, ease: 'back.out(2.8)' }, 1)
    .to(pose, { tilt: 0, duration: 0.92, ease: 'back.out(2.24)' }, 1)
    .to(pose, { rise: 0, duration: 0.92, ease: 'power3.out' }, 1)
    .to(pose, { phase: 0.6, duration: 2, ease: 'none' }, 1)
    .to(pose, { shine: 1, duration: 1.06, ease: 'power1.inOut' }, 1)
    .to(pose, { fold: 0, duration: 0.74, ease: 'sine.inOut' }, 1.24)
    .to(pose, { bend: -1.33, duration: 0.74, ease: 'sine.inOut' }, 1.24)
    .to(pose, { wave: 0, duration: 2, ease: 'elastic.out(1, 0.42)' }, 1.24)
    .to(pose, { bend: 0, duration: 0.4, ease: 'sine.inOut' }, 1.98)
    // As in the original, the strips keep their 3D transforms after settling: each strip
    // stays its own composited layer, drawn once and only moved during the sweep. Flattening
    // them, or putting a filter on the sticker, forces every masked strip to be redrawn per frame.
    .call(() => gsap.ticker.remove(draw), undefined, TIMING.stickerSettled);

  // Hold here (sticker resting) if the next scene is still loading.
  let held = false;
  intro.call(
    () => {
      if (held) return;
      held = true;
      intro.pause();
      beforeSweep().then(() => intro.play());
    },
    undefined,
    TIMING.sweep - 0.01,
  );

  panels.forEach((panel, index) => {
    const at = TIMING.sweep + SWEEP_DELAYS[index];
    const motion = { duration: 1.05 + index * 0.019, ease: 'power3.inOut' };
    intro.to(panel, { yPercent: -100, ...motion }, at);
    // A panel's glow moves the opposite way in step, so it stays fixed on screen while the
    // curve wipes across it. A dark gradient sliding over the screen makes its colour steps
    // crawl, which reads as a shimmer; the original's panels were flat colours.
    const glow = panel.querySelector<HTMLElement>(':scope > .panel-glow');
    if (glow) intro.to(glow, { yPercent: 100, ...motion }, at);
  });

  intro.call(onReveal, undefined, TIMING.reveal).call(onDone, undefined, TIMING.done);

  return {
    play: () => intro.play(),
    kill: () => {
      gsap.ticker.remove(draw);
      intro.kill();
    },
  };
}
