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
    exportTitle: 'MERRY CHRISTMAS',
    exportSubtitle: 'A little Christmas magic, made by you.',
    exportFooter: 'Made with love.',
    exportFileName: 'My-Christmas-Tree.png',
  },
} as const;
