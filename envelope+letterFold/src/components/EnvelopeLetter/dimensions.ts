/**
 * Every size in the piece, in the envelope's own layout pixels. The envelope,
 * ribbon and letter all share one scale, so these proportions always hold.
 */
export const ENVELOPE = { width: 760, height: 440 } as const;

/** The folded letter is one panel; opened, it is three of them. */
const PANEL_HEIGHT = 320;
export const LETTER = {
  width: 700,
  panelHeight: PANEL_HEIGHT,
  height: PANEL_HEIGHT * 3,
} as const;
