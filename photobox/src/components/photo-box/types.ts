export type Photo = {
  id: string;
  src: string;
  /** Describes the picture for people who cannot see it. */
  alt: string;
  /** Written by hand on the back of the print. */
  title: string;
  note?: string;
  orientation?: "landscape" | "portrait";
};
