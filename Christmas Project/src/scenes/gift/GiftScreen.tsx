import { forwardRef } from 'react';
import { HandNote } from '@/components/HandNote';
import { site } from '@/config/site';

type Props = {
  kind: 'photos' | 'letter';
  onBack: () => void;
};

/**
 * A full-screen page that a thing from the gift opens: the photo book or the letter.
 * Placeholders for now; their components come later.
 */
export const GiftScreen = forwardRef<HTMLDivElement, Props>(function GiftScreen({ kind, onBack }, ref) {
  const copy = site.gift.screens[kind];
  return (
    <div ref={ref} className="gift-screen" data-kind={kind} role="dialog" aria-modal="true" aria-labelledby={`gift-screen-${kind}`}>
      <HandNote className="gift-screen__back" arrow="before" arrowFlip arrowTurn={-60} onClick={onBack}>
        {site.gift.back}
      </HandNote>
      <div className="gift-screen__body">
        <p className="gift__eyebrow">{copy.eyebrow}</p>
        <h2 id={`gift-screen-${kind}`} className="gift-screen__title">
          {copy.title}
        </h2>
        <p className="gift-screen__note">{copy.note}</p>
      </div>
    </div>
  );
});
