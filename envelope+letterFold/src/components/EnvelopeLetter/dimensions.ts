/**
 * Every size in the piece, in the envelope's own layout pixels. The envelope,
 * ribbon and letter all share one scale, so these proportions always hold.
 */
export const ENVELOPE = { width: 680, height: 440 } as const;

/** The folded letter is one panel: the original 400 x 620 card, lying landscape. */
const PANEL_HEIGHT = 400;
export const LETTER = {
  width: 620,
  panelHeight: PANEL_HEIGHT,
  height: PANEL_HEIGHT * 3,
} as const;
