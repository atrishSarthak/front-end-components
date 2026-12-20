/** One picture in a strip. `x` and `y` (0 to 1) are the point to keep in frame, `zoom` crops in. */
export type Frame = string | { src: string; x?: number; y?: number; zoom?: number };

/** A photo-booth strip: four frames, top to bottom. */
export type Strip = {
  id: string;
  frames: Frame[];
  /** Describes the four pictures for people who cannot see them. */
  alt: string;
  /** Written by hand on the back. */
  note?: string;
  /** Booths print in black and white unless told otherwise. */
  tone?: "mono" | "color";
};

export type Letter = { to: string; from: string; message: string };
