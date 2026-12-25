/**
 * Everything personal about this Christmas lives here, so later scenes
 * (booth, letter, gift box) read from one place.
 */
export const site = {
  title: 'Merry Christmas',
  logo: {
    src: '/assets/brand/christmas-logo.webp',
    alt: 'Merry Christmas. Made with love by Sarthak.',
  },
  tree: {
    eyebrow: 'A LITTLE CHRISTMAS MAGIC',
    /** One entry per line of the curved headline. */
    headline: ['MERRY', 'CHRISTMAS'],
  },
  booth: {
    eyebrow: 'A LITTLE MEMORY',
    /** Revealed one line at a time on the closed curtains; the last line is the accent. */
    lines: ["Christmas isn't just about the tree.", "It's about the memories we share.", 'And memories mean clicking pictures, together.'],
    /** Describes the film for screen readers. */
    filmAlt: 'Two friends in Santa hats step up to a vintage Christmas photo booth, put an arm around each other and the flash goes off.',
  },
  gift: {
    eyebrow: 'SCENE THREE',
    title: 'The Gift Scene',
    note: 'Coming soon.',
  },
} as const;
