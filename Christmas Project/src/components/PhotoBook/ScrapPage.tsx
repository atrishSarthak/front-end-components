import type { BookSpread } from '@/config/photoBook';

type Props = { spread: BookSpread; index: number; stamp: { ring: string; centre: string } };

/**
 * A left page of the photo book, in the manner of x-book's sketchbook: a rubber stamp
 * in red ink, a note on a ticket held by washi tape, a date stamp, and stickers.
 * Everything is sized in the page's own units (cqw), so it scales with the book.
 */
export function ScrapPage({ spread, index, stamp }: Props) {
  const id = `pb-ring-${index}`;
  return (
    <span className="pb-scrap">
      {/* The round rubber stamp, its words around the ring, a little tree in the middle. */}
      <svg className="pb-stamp" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <path id={id} d="M100 100m-74 0a74 74 0 1 1 148 0a74 74 0 1 1-148 0" />
        </defs>
        <circle cx="100" cy="100" r="94" fill="none" stroke="currentColor" strokeWidth="5" />
        <circle cx="100" cy="100" r="56" fill="none" stroke="currentColor" strokeWidth="3" />
        <text fontSize="19" letterSpacing="3.2" fill="currentColor">
          <textPath href={`#${id}`}>{stamp.ring}</textPath>
        </text>
        <path d="M100 62 120 94h-10l16 24h-12l16 22H70l16-22H74l16-24H80z" fill="currentColor" />
        <rect x="95" y="140" width="10" height="9" fill="currentColor" />
      </svg>

      <span className="pb-ticket" style={{ rotate: `${index % 2 ? 2.5 : -3}deg` }}>
        <span className="pb-tape" />
        <span className="pb-ticket__head">
          <span>a little note</span>
          <span>No. {String(index + 1).padStart(2, '0')}</span>
        </span>
        <span className="pb-ticket__note">{spread.note}</span>
        <span className="pb-ticket__foot">— for you</span>
      </span>

      <span className="pb-date" style={{ rotate: `${index % 2 ? -6 : 5}deg` }}>
        {spread.date}
      </span>

      {spread.stickers.map((sticker, i) => (
        <img
          key={i}
          className="pb-sticker"
          src={sticker.src}
          alt=""
          draggable={false}
          style={{ left: `${sticker.x}%`, top: `${sticker.y}%`, width: `${sticker.size}%`, rotate: `${sticker.rotate}deg` }}
        />
      ))}
    </span>
  );
}
