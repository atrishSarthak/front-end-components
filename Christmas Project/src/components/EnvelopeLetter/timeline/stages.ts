import { SCROLL_EXTENSION } from "./scrollClock";

export type Range = readonly [from: number, to: number];

/** Ribbon stage, on the overall clock. */
export const RIBBON: Range = [0.012, 0.245];

/** The envelope clock starts while the last of the ribbon is leaving. */
const ENVELOPE_START = 0.19;
export const toEnvelopeClock = (overall: number) => (overall - ENVELOPE_START) / (1 - ENVELOPE_START);
export const toOverallClock = (p: number) => ENVELOPE_START + p * (1 - ENVELOPE_START);

/** Stages on the envelope clock. The first three are the approved envelope timings. */
export const STAGES = {
  open: [0.08, 0.28],
  extract: [0.28, 0.48],
  settle: [0.48, 0.65],
  firstFold: [0.67, 0.86],
  secondFold: [0.86, 1.05],
  read: [1.07, 1.2],
} as const satisfies Record<string, Range>;

const END = 1.24;
export const OVERALL_END = toOverallClock(END);

/** Scroll distance of one clock unit in the envelope experiment, so its pace is unchanged. */
const SVH_PER_UNIT = 476.1 / (1 + SCROLL_EXTENSION);
export const CLOCK_LENGTH = OVERALL_END + SCROLL_EXTENSION;
export const SECTION_HEIGHT = `${(100 + SVH_PER_UNIT * CLOCK_LENGTH).toFixed(2)}svh`;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = ([a, b]: Range, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** GSAP's power2.inOut, the ease used by the paper letter reveal. */
export const foldEase = ([a, b]: Range, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t < 0.5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3;
};
