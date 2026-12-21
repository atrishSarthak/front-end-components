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
    heading: 'Christmas looks better',
    headingAccent: 'with you.',
    lede: 'Pick your favorite ornaments, decorate the tree and make this Christmas a little more magical.',
    exportTitle: 'MERRY CHRISTMAS',
    exportSubtitle: 'A little Christmas magic, made by you.',
    exportFooter: 'Made with love.',
    exportFileName: 'My-Christmas-Tree.png',
  },
} as const;
