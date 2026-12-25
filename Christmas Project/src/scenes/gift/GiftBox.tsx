import { HandNote } from '@/components/HandNote';
import { site } from '@/config/site';
import type { ItemId } from './opening';

type Props = {
  onOpen: () => void;
  onChoose: (item: ItemId) => void;
  /** The lid is off and the things inside can be chosen. */
  open: boolean;
  focused: ItemId | null;
};

const SIDES = ['front', 'right', 'back', 'left'] as const;

/**
 * The gift box, built in CSS 3D from the generated surfaces (lid top, sides, the inside
 * with its tissue, the velvet bow), so it can turn from the view under the tree to the
 * view from above in one continuous move. The three things inside sit in the same 3D
 * space and rise out of it (see opening.ts).
 *
 * Layers: anchor (where it is on screen, and its perspective) > tilt (the camera angle)
 * > box (its turn on the floor; the floor is the box's own plane, its height is +z).
 */
export function GiftBox({ onOpen, onChoose, open, focused }: Props) {
  const { items, actions } = site.gift;
  return (
    <div className="giftbox-anchor" data-open={open || undefined} data-focused={focused ?? undefined}>
      <div className="giftbox-tilt">
        <div className="giftbox">
          <div className="giftbox__shadow" />
          {SIDES.map((side) => (
            <div key={side} className="giftbox__face giftbox__side" data-side={side} />
          ))}
          <div className="giftbox__face giftbox__inside" />

          <div className="giftbox__lid">
            {SIDES.map((side) => (
              <div key={side} className="giftbox__face giftbox__rim" data-side={side} />
            ))}
            <div className="giftbox__face giftbox__top" />
            <span className="giftbox__bow">
              <img src="/assets/gift/bow.webp" alt="" draggable={false} />
            </span>
          </div>

          {/* What is inside: hidden until the lid is off. */}
          <button type="button" className="gift-item" data-item="book" onClick={() => onChoose('book')} disabled={!open} aria-label={items.book}>
            <span className="gift-item__body">
              <span className="gift-book">
                <img src="/assets/gift/book.jpg" alt="" draggable={false} />
              </span>
              <HandNote className="gift-item__label" arrow="before" arrowFlip arrowTurn={-38}>
                {items.book}
                <span className="gift-item__action">{actions.book}</span>
              </HandNote>
            </span>
          </button>
          <button
            type="button"
            className="gift-item"
            data-item="bouquet"
            onClick={(event) => {
              event.stopPropagation();
              onChoose('bouquet');
            }}
            disabled={!open}
            aria-label={items.bouquet}
            aria-pressed={focused === 'bouquet'}
          >
            <span className="gift-item__body">
              <img className="gift-bouquet" src="/assets/gift/bouquet.webp" alt="" draggable={false} />
              <HandNote className="gift-item__label" arrow="before" arrowFlip arrowTurn={-38}>
                {items.bouquet}
                <span className="gift-item__action">{actions.bouquet}</span>
              </HandNote>
            </span>
          </button>
          <button type="button" className="gift-item" data-item="letter" onClick={() => onChoose('letter')} disabled={!open} aria-label={items.letter}>
            <span className="gift-item__body">
              {/* The letter screen's envelope (EnvelopeLetter), small: its paper, flap, seams and ribbon. */}
              <span className="gift-envelope">
                <span className="gift-envelope__part gift-envelope__left" />
                <span className="gift-envelope__part gift-envelope__right" />
                <span className="gift-envelope__part gift-envelope__pocket" />
                <span className="gift-envelope__part gift-envelope__flap">
                  <span className="gift-envelope__emboss">{site.gift.envelope}</span>
                </span>
                <span className="gift-envelope__ribbon gift-envelope__ribbon--down" />
                <span className="gift-envelope__ribbon gift-envelope__ribbon--across" />
                <span className="gift-envelope__knot" />
              </span>
              <HandNote className="gift-item__label" arrow="before" arrowFlip arrowTurn={-38}>
                {items.letter}
                <span className="gift-item__action">{actions.letter}</span>
              </HandNote>
            </span>
          </button>
        </div>
      </div>
      {/* The closed box is the button: a flat square over it, so the 3D layers stay out of the hit test. */}
      <button type="button" className="giftbox__hit" onClick={onOpen} aria-label={site.gift.openLabel} />
    </div>
  );
}
