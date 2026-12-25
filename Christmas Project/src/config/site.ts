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
    eyebrow: 'ONE MORE THING',
    title: 'Something under the tree is for you',
    hint: 'open me',
    openLabel: 'Open the gift',
    close: 'put it all back under the tree',
    closeLabel: 'Put everything back in the box, under the tree',
    back: 'back to the gift',
    /** Written on the envelope; its wax seal carries the initial. */
    envelope: 'For you',
    seal: 'S',
    items: {
      book: 'our photo book',
      bouquet: 'flowers, for you',
      letter: 'a letter, for you',
    },
    /** Placeholder pages until their components arrive. */
    screens: {
      photos: { eyebrow: 'THE CHRISTMAS PHOTO BOOK', title: 'Our photo book', note: 'The flip book goes here. Coming soon.' },
      letter: { eyebrow: 'A LETTER FOR YOU', title: 'The letter', note: 'The letter goes here. Coming soon.' },
    },
  },
} as const;
