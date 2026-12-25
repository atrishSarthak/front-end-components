/**
 * The photo book, laid out like x-book's sketchbook spreads: on the left page a little
 * collage (stickers, a rubber stamp, a note on a ticket), on the right one photo.
 *
 * Photos: public/assets/book/photo-N.jpg (landscape, 3:2 fills the frame exactly), in a fixed order.
 * Stickers: public/assets/book/stickers/ (SVG or PNG with transparency). Each is placed
 * by its centre (x, y in % of the page), its width (size, % of the page) and a turn.
 */
export type Sticker = { src: string; x: number; y: number; size: number; rotate: number };
export type BookSpread = {
  photo: string;
  /** The note on the ticket, a few short lines. */
  note: string;
  /** The date stamp, as it should read. */
  date: string;
  stickers: Sticker[];
};

const S = (name: string) => `/assets/book/stickers/${name}.svg`;

export const PHOTO_BOOK = {
  cover: '/assets/gift/book.jpg',
  title: 'The Christmas Photo Book',
  /** Under the title on the first page. */
  subtitle: '25/12/26',
  /** Around the rubber stamp on the left pages. */
  stamp: { ring: 'MERRY CHRISTMAS · 2026 ·', centre: '25' },
  spreads: [
    {
      photo: '/assets/book/photo-1.jpg',
      note: 'The OG pose. Where it all started.',
      date: '25 12 26',
      stickers: [
        { src: S('dog'), x: 74, y: 22, size: 30, rotate: 8 },
        { src: S('paw'), x: 22, y: 82, size: 17, rotate: -14 },
      ],
    },
    {
      photo: '/assets/book/photo-2.jpg',
      note: 'You did it. No, you did.',
      date: '25 12 26',
      stickers: [
        { src: S('cat'), x: 26, y: 78, size: 30, rotate: -8 },
        { src: S('heart'), x: 78, y: 18, size: 16, rotate: 12 },
      ],
    },
    {
      photo: '/assets/book/photo-3.jpg',
      note: 'Deep in thought, about absolutely nothing.',
      date: '25 12 26',
      stickers: [
        { src: S('dog'), x: 24, y: 80, size: 26, rotate: -10 },
        { src: S('bone'), x: 78, y: 82, size: 20, rotate: 0 },
        { src: S('heart'), x: 80, y: 20, size: 14, rotate: -8 },
      ],
    },
    {
      photo: '/assets/book/photo-4.jpg',
      note: 'Stacked up, same squish, twice.',
      date: '25 12 26',
      stickers: [
        { src: S('cat'), x: 76, y: 20, size: 28, rotate: 10 },
        { src: S('paw'), x: 24, y: 84, size: 16, rotate: 18 },
      ],
    },
    {
      photo: '/assets/book/photo-5.jpg',
      note: 'Shocked vs. smug. Guess who is who.',
      date: '25 12 26',
      stickers: [
        { src: S('dog'), x: 76, y: 80, size: 28, rotate: 6 },
        { src: S('cat'), x: 22, y: 82, size: 24, rotate: -12 },
      ],
    },
    {
      photo: '/assets/book/photo-6.jpg',
      note: 'That is it for now. See you soon.',
      date: '25 12 26',
      stickers: [
        { src: S('heart'), x: 24, y: 80, size: 18, rotate: -10 },
        { src: S('cat'), x: 78, y: 22, size: 26, rotate: 8 },
        { src: S('paw'), x: 78, y: 84, size: 14, rotate: 22 },
      ],
    },
  ] satisfies BookSpread[],
};
