/**
 * The photo book's pages. Each spread is one 2:1 image across both pages (left half on
 * the left page, right half on the right), as in x-book; put the files in
 * public/assets/book and list them here. The title shows under the book on that spread.
 */
export const PHOTO_BOOK = {
  cover: '/assets/gift/book.jpg',
  title: 'The Christmas Photo Book',
  dedication: 'for you, from me',
  spreads: [
    { src: '/assets/book/spread-1.jpg', title: 'the first one' },
    { src: '/assets/book/spread-2.jpg', title: 'the second one' },
    { src: '/assets/book/spread-3.jpg', title: 'the third one' },
    { src: '/assets/book/spread-4.jpg', title: 'the fourth one' },
    { src: '/assets/book/spread-5.jpg', title: 'the fifth one' },
    { src: '/assets/book/spread-6.jpg', title: 'the last one' },
  ],
} as const;
