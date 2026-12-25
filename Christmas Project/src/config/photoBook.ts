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
  /** A few on the photo page too, around (or just over the corner of) the picture. */
  photoStickers?: Sticker[];
};

/** Her pets, cut out (PNG). */
const P = (n: number) => `/assets/book/stickers/pets/pet-${n}.png`;
/** Christmas ones (SVG). */
const X = (name: string) => `/assets/book/stickers/xmas/${name}.svg`;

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
      note: 'The OG pose.',
      date: '25 12 26',
      stickers: [
        { src: P(1), x: 76, y: 20, size: 20, rotate: 8 },
        { src: X('hat'), x: 22, y: 84, size: 13, rotate: -12 },
        { src: X('star'), x: 86, y: 86, size: 9, rotate: 14 },
      ],
      photoStickers: [
        { src: X('star'), x: 88, y: 24, size: 11, rotate: 12 },
        { src: X('holly'), x: 14, y: 82, size: 12, rotate: -8 },
      ],
    },
    {
      photo: '/assets/book/photo-2.jpg',
      note: 'You did it. No, you did.',
      date: '25 12 26',
      stickers: [
        { src: P(7), x: 24, y: 82, size: 21, rotate: -8 },
        { src: X('ornament'), x: 80, y: 18, size: 11, rotate: 10 },
        { src: X('holly'), x: 82, y: 86, size: 12, rotate: -6 },
      ],
      photoStickers: [
        { src: X('hat'), x: 14, y: 22, size: 13, rotate: -16 },
        { src: X('candy'), x: 88, y: 80, size: 8, rotate: 14 },
      ],
    },
    {
      photo: '/assets/book/photo-3.jpg',
      note: 'Deep in thought, about absolutely nothing.',
      date: '25 12 26',
      stickers: [
        { src: P(3), x: 78, y: 82, size: 21, rotate: 6 },
        { src: X('tree'), x: 80, y: 18, size: 11, rotate: -8 },
        { src: P(9), x: 22, y: 84, size: 18, rotate: -10 },
      ],
      photoStickers: [
        { src: X('ornament'), x: 88, y: 22, size: 10, rotate: 8 },
        { src: X('star'), x: 12, y: 80, size: 9, rotate: -12 },
      ],
    },
    {
      photo: '/assets/book/photo-4.jpg',
      note: 'Stacked up.',
      date: '25 12 26',
      stickers: [
        { src: P(4), x: 76, y: 20, size: 19, rotate: 9 },
        { src: X('candy'), x: 24, y: 84, size: 9, rotate: -18 },
        { src: X('star'), x: 84, y: 86, size: 9, rotate: -10 },
      ],
      photoStickers: [
        { src: X('antlers'), x: 14, y: 21, size: 14, rotate: -8 },
        { src: X('tree'), x: 88, y: 80, size: 10, rotate: 6 },
      ],
    },
    {
      photo: '/assets/book/photo-5.jpg',
      note: 'Shocked vs. smug.',
      date: '25 12 26',
      stickers: [
        { src: P(2), x: 22, y: 82, size: 16, rotate: -6 },
        { src: X('antlers'), x: 78, y: 17, size: 14, rotate: 6 },
        { src: P(6), x: 80, y: 82, size: 19, rotate: 8 },
      ],
      photoStickers: [
        { src: X('candy'), x: 88, y: 23, size: 8, rotate: 16 },
        { src: X('ornament'), x: 13, y: 80, size: 10, rotate: -8 },
      ],
    },
    {
      photo: '/assets/book/photo-6.jpg',
      note: "That's it for now. See you soon.",
      date: '25 12 26',
      stickers: [
        { src: P(8), x: 78, y: 20, size: 20, rotate: 8 },
        { src: X('holly'), x: 22, y: 86, size: 12, rotate: 8 },
        { src: P(5), x: 82, y: 82, size: 15, rotate: -6 },
      ],
      photoStickers: [
        { src: X('tree'), x: 12, y: 23, size: 10, rotate: -8 },
        { src: X('hat'), x: 88, y: 79, size: 12, rotate: 14 },
      ],
    },
  ] satisfies BookSpread[],
};
