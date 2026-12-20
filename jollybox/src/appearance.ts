// SVG units, shared with the high-resolution canvas export.
export const lightAppearance = {
  haloRadius: 18,
  haloBlur: 7,
  haloOpacity: 0.80,
  innerRadius: 8,
  bulbRx: 4.6,
  bulbRy: 6.9,
  coreRx: 1.8,
  coreRy: 3.4,
};

// Stable variation prevents a synchronized pendulum effect or changes on reorder.
export function breezeTiming(id: string) {
  const seed = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return { '--breeze-duration': `${7.8 + (seed % 27) / 10}s`, '--breeze-delay': `${-(seed % 80) / 10}s` };
}

export const MAX_WIND = 200;

// 0-100% is linear. Past 100% the main sway keeps growing at a gentler rate, and a small,
// quicker flutter fades in, so stronger wind reads as livelier air rather than a wild swing.
export function windMotion(strength: number) {
  const extra = Math.max(0, strength - 100);
  const sway = Math.min(100, strength) + extra * 0.6;
  return {
    gusty: extra > 0,
    angle: sway * 0.045,        // ornament swing, degrees
    settle: sway * -0.014,
    back: sway * -0.038,
    flutter: extra * 0.006,     // quick ornament tremble, degrees
    branch: sway * 0.11,        // needle displacement, px
    branchFlutter: extra * 0.03,
  };
}
