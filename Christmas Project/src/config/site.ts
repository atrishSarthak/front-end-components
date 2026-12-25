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
    /** Revealed one line at a time on the closed curtains, word by word. */
    lines: ["It's not just about the tree.", "It's also about saving the good parts,"],
    /** The sentence's end, in two lines: it arrives once the curtains are open, over the film's first frames. */
    inside: ['maybe a vintage photo booth', 'could help.'],
    /** Describes the film for screen readers. */
    filmAlt: 'Two friends in Santa hats step up to a vintage Christmas photo booth, put an arm around each other and the flash goes off.',
  },
  gift: {
    eyebrow: 'ONE MORE THING',
    title: 'Something under the tree is for you',
    /** The cue over the gift when the room comes into view. */
    cue: 'click to open',
    openLabel: 'Open the gift',
    close: 'put it all back under the tree',
    closeLabel: 'Put everything back in the box, under the tree',
    back: 'back to the gift',
    /** Pressed into the envelope's flap (on the gift's envelope and the letter's). */
    envelope: 'For you',
    items: {
      book: 'the photo book',
      bouquet: 'flowers, for you',
      letter: 'a letter too',
    },
    /** The small line under each thing's note, once it is out. */
    actions: {
      book: 'click to open',
      bouquet: 'click to see',
      letter: 'click to open',
    },
    /** The screens' names, for screen readers. */
    screens: {
      photos: 'Our photo book',
      letter: 'A letter for you',
    },
    book: { prev: 'back', next: 'next', hint: 'open it' },
    letter: {
      labels: {
        unwrap: 'scroll slowly to untie it',
        open: 'scroll slowly to open it',
        skip: 'skip to the letter',
        replay: 'read it again from the start',
      },
      /** Placeholder: the real letter goes here (it must fit one 700 x 960 sheet). */
      paragraphs: [
        'Dear you,',
        'This is where the letter goes. Write it here, in site.ts, a paragraph to a line, and it is printed onto the paper as it unfolds.',
        'It can be as long as about this much again, before it runs out of sheet.',
        'Merry Christmas,',
        'me',
      ],
    },
  },
} as const;
