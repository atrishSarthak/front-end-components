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
        { src: P(1), x: 77, y: 18, size: 18, rotate: 4 },
        { src: P(2), x: 19, y: 83, size: 17, rotate: -8 },
        { src: P(3), x: 52, y: 87, size: 14, rotate: 4 },
        { src: X('hat'), x: 86, y: 84, size: 10, rotate: 4 },
        { src: X('antlers'), x: 11, y: 52, size: 9, rotate: 13 },
        { src: X('tree'), x: 89, y: 47, size: 8, rotate: 5 },
      ],
      photoStickers: [
        { src: X('ornament'), x: 12, y: 22, size: 12, rotate: -13 },
        { src: X('candy'), x: 88, y: 79, size: 11, rotate: -12 },
        { src: X('holly'), x: 30, y: 88, size: 8, rotate: 6 },
        { src: P(7), x: 72, y: 89, size: 12, rotate: 8 },
      ],
    },
    {
      photo: '/assets/book/photo-2.jpg',
      note: 'You did it. No, you did.',
      date: '25 12 26',
      stickers: [
        { src: P(4), x: 77, y: 18, size: 18, rotate: 12 },
        { src: P(5), x: 19, y: 83, size: 17, rotate: -5 },
        { src: P(6), x: 52, y: 87, size: 14, rotate: 7 },
        { src: X('star'), x: 86, y: 84, size: 10, rotate: 7 },
        { src: X('ornament'), x: 11, y: 52, size: 9, rotate: -13 },
        { src: X('candy'), x: 89, y: 47, size: 8, rotate: 5 },
      ],
      photoStickers: [
        { src: X('hat'), x: 12, y: 22, size: 12, rotate: -10 },
        { src: X('antlers'), x: 88, y: 79, size: 11, rotate: -12 },
        { src: X('tree'), x: 30, y: 88, size: 8, rotate: -15 },
        { src: P(1), x: 72, y: 89, size: 12, rotate: -8 },
      ],
    },
    {
      photo: '/assets/book/photo-3.jpg',
      note: 'Deep in thought, about absolutely nothing.',
      date: '25 12 26',
      stickers: [
        { src: P(7), x: 77, y: 18, size: 18, rotate: -5 },
        { src: P(8), x: 19, y: 83, size: 17, rotate: -10 },
        { src: P(9), x: 52, y: 87, size: 14, rotate: 7 },
        { src: X('holly'), x: 86, y: 84, size: 10, rotate: 13 },
        { src: X('hat'), x: 11, y: 52, size: 9, rotate: 11 },
        { src: X('antlers'), x: 89, y: 47, size: 8, rotate: -17 },
      ],
      photoStickers: [
        { src: X('star'), x: 12, y: 22, size: 12, rotate: 8 },
        { src: X('ornament'), x: 88, y: 79, size: 11, rotate: -4 },
        { src: X('candy'), x: 30, y: 88, size: 8, rotate: 10 },
        { src: P(4), x: 72, y: 89, size: 12, rotate: 4 },
      ],
    },
    {
      photo: '/assets/book/photo-4.jpg',
      note: 'Stacked up.',
      date: '25 12 26',
      stickers: [
        { src: P(1), x: 77, y: 18, size: 18, rotate: 7 },
        { src: P(2), x: 19, y: 83, size: 17, rotate: 9 },
        { src: P(3), x: 52, y: 87, size: 14, rotate: -10 },
        { src: X('tree'), x: 86, y: 84, size: 10, rotate: -5 },
        { src: X('star'), x: 11, y: 52, size: 9, rotate: -7 },
        { src: X('ornament'), x: 89, y: 47, size: 8, rotate: -18 },
      ],
      photoStickers: [
        { src: X('holly'), x: 12, y: 22, size: 12, rotate: -7 },
        { src: X('hat'), x: 88, y: 79, size: 11, rotate: -16 },
        { src: X('antlers'), x: 30, y: 88, size: 8, rotate: 7 },
        { src: P(7), x: 72, y: 89, size: 12, rotate: -9 },
      ],
    },
    {
      photo: '/assets/book/photo-5.jpg',
      note: 'Shocked vs. smug.',
      date: '25 12 26',
      stickers: [
        { src: P(4), x: 77, y: 18, size: 18, rotate: 9 },
        { src: P(5), x: 19, y: 83, size: 17, rotate: 9 },
        { src: P(6), x: 52, y: 87, size: 14, rotate: 7 },
        { src: X('candy'), x: 86, y: 84, size: 10, rotate: 11 },
        { src: X('holly'), x: 11, y: 52, size: 9, rotate: 11 },
        { src: X('hat'), x: 89, y: 47, size: 8, rotate: 9 },
      ],
      photoStickers: [
        { src: X('tree'), x: 12, y: 22, size: 12, rotate: -16 },
        { src: X('star'), x: 88, y: 79, size: 11, rotate: 10 },
        { src: X('ornament'), x: 30, y: 88, size: 8, rotate: 16 },
        { src: P(1), x: 72, y: 89, size: 12, rotate: -9 },
      ],
    },
    {
      photo: '/assets/book/photo-6.jpg',
      note: "That's it for now. See you soon.",
      date: '25 12 26',
      stickers: [
        { src: P(7), x: 77, y: 18, size: 18, rotate: -4 },
        { src: P(8), x: 19, y: 83, size: 17, rotate: -8 },
        { src: P(9), x: 52, y: 87, size: 14, rotate: -9 },
        { src: X('antlers'), x: 86, y: 84, size: 10, rotate: 13 },
        { src: X('tree'), x: 11, y: 52, size: 9, rotate: -4 },
        { src: X('star'), x: 89, y: 47, size: 8, rotate: -15 },
      ],
      photoStickers: [
        { src: X('candy'), x: 12, y: 22, size: 12, rotate: -8 },
        { src: X('holly'), x: 88, y: 79, size: 11, rotate: -13 },
        { src: X('hat'), x: 30, y: 88, size: 8, rotate: 5 },
        { src: P(4), x: 72, y: 89, size: 12, rotate: -7 },
      ],
    },
  ] satisfies BookSpread[],
};
