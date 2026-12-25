/*
 * The colour sweep: the preloader plays it on a clock, the booth-to-gift transition
 * (components/SceneSweep) plays it when the booth film ends. One list, so the two always match.
 */

/**
 * Panels that sweep up after the sticker, top to bottom. The first is the green sticker
 * sheet; like the original, the one light band comes early and the colours deepen
 * towards the end. The last is the hero's own backdrop, so the reveal has no seam.
 */
export type SweepPanel = { color: string; glow?: string };

export const SWEEP_PANELS: SweepPanel[] = [
  // Glows use the shared --backdrop-size, so they line up exactly with the
  // first-paint cover (index.html) and with the page backdrop underneath.
  // The green velvet (with the first-paint cover in index.html showing the same image).
  { color: 'var(--color-green-deep)', glow: "#0a2217 url('/assets/brand/preloader-bg.jpg') 50% 50% / cover no-repeat" },
  { color: 'var(--color-ivory)' },
  { color: 'var(--color-gold)' },
  { color: 'var(--color-red)' },
  { color: 'var(--color-green)' },
  { color: 'var(--color-burgundy)' },
  { color: 'var(--color-red-deep)', glow: 'var(--bg-backdrop) 0 0 / var(--backdrop-size) no-repeat' },
];

/** When each panel starts moving (seconds after the first), and how long a panel takes. */
export const SWEEP_DELAYS = [0, 0.099, 0.17, 0.285, 0.373, 0.434, 0.539];
export const SWEEP_DURATION = 1.05;
