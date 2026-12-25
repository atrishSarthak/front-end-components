import { Suspense, forwardRef, lazy, useEffect, useRef } from 'react';
import { HandNote } from '@/components/HandNote';
import { PhotoBook } from '@/components/PhotoBook';
import { ScrollHint } from '@/components/ScrollHint';
import { PHOTO_BOOK } from '@/config/photoBook';
import { site } from '@/config/site';
import { smoothScrollElement } from '@/lib/smoothScroll';
import { track } from '@/lib/track';

// The letter brings three.js: loaded when first needed (GiftScene fetches it while the gift sits open).
const EnvelopeLetter = lazy(() =>
  import('@/components/EnvelopeLetter').then((m) => ({
    default: m.EnvelopeLetter,
  })),
);

type Props = {
  kind: 'photos' | 'letter';
  /** The sweep that brought it up has finished. */
  settled: boolean;
  onBack: () => void;
};

/**
 * The full-screen page a thing from the gift opens. Each shows the same object that came
 * out of the box (the same cover, the same envelope and ribbon), at full size:
 * the photo book, whose pages turn; the letter, which scrolls through its own sequence
 * (untie the ribbon, open the envelope, unfold the letter) in this screen's own scroll.
 */
export const GiftScreen = forwardRef<HTMLDivElement, Props>(function GiftScreen({ kind, settled, onBack }, ref) {
  const scroller = useRef<HTMLDivElement>(null);
  const { letter } = site.gift;

  // The letter scrolls smoothly, as the page does, with the wheel anywhere over it.
  useEffect(() => {
    if (kind !== 'letter' || !scroller.current) return;
    return smoothScrollElement(scroller.current);
  }, [kind]);

  // The letter read to the end (unfolded): recorded once.
  useEffect(() => {
    const box = scroller.current;
    if (kind !== 'letter' || !box) return;
    const check = () => box.scrollTop + box.clientHeight >= box.scrollHeight * 0.92 && track('letter_unfolded', undefined, true);
    box.addEventListener('scroll', check, { passive: true });
    return () => box.removeEventListener('scroll', check);
  }, [kind]);
  return (
    <div ref={ref} className="gift-screen" data-kind={kind} role="dialog" aria-modal="true" aria-label={site.gift.screens[kind]}>
      <HandNote className="gift-screen__back" arrow="before" arrowFlip arrowTurn={-60} onClick={onBack}>
        {site.gift.back}
      </HandNote>

      {kind === 'photos' ? (
        <div className="gift-screen__book">
          <PhotoBook {...PHOTO_BOOK} labels={site.gift.book} />
        </div>
      ) : (
        <>
          {/* Its own scroll: the page under it stays still (and the page's smooth scroll lets it be). */}
          {/* The same cue as the first scene's, following the letter's own scroll. */}
          <ScrollHint active={settled} scroller={scroller} label={letter.labels.scroll} />
          <div ref={scroller} className="gift-screen__scroll" data-lenis-prevent="">
            <div className="gift-screen__scroll-content">
              {/* Started once the sweep is over: setting up its WebGL takes a moment, unseen while nothing moves. */}
              {settled && (
                <Suspense fallback={null}>
                  <EnvelopeLetter className="gift-letter" theme="dark" scroller={scroller} inscription={site.gift.envelope} labels={letter.labels}>
                    {letter.paragraphs.map((text, i) => (
                      <p key={i}>{text}</p>
                    ))}
                  </EnvelopeLetter>
                </Suspense>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
});
