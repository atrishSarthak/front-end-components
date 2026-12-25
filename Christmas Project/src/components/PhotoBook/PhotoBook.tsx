import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { HandNote } from '@/components/HandNote';
import type { BookSpread } from '@/config/photoBook';
import { ScrapPage } from './ScrapPage';
import './photoBook.css';

gsap.registerPlugin(CustomEase);
CustomEase.create('pageTurn', '.42,.05,.25,1');

type Props = {
  cover: string;
  title: string;
  dedication: string;
  signature: string;
  stamp: { ring: string; centre: string };
  spreads: readonly BookSpread[];
  /** Opens the cover on its own a moment after it appears. */
  autoOpen?: boolean;
  labels?: { prev: string; next: string; hint: string };
};

type Side = 'left' | 'right';
/** One half of an open book: a page. */
type Half =
  | { kind: 'none' }
  | { kind: 'cover' }
  | { kind: 'endpaper' }
  | { kind: 'title' }
  | { kind: 'scrap'; spread: BookSpread; index: number }
  | { kind: 'photo'; src: string };
type Page = { left: Half; right: Half };
type Turn = { from: number; to: number; duration: number; ease: string };

const LABELS = { prev: 'back', next: 'next', hint: 'open it' };

/**
 * A photo book whose pages turn, after x-book by Hank-D-Tank: its sketchbook spreads
 * (a collage on the left page, one picture on the right) and its page that turns over
 * in 3D with GSAP. It starts closed, the cover alone in the middle as it came out of the
 * gift; opened, it slides over so the spread is centred. Click a page, the arrows, or
 * use the arrow keys.
 */
export function PhotoBook({ cover, title, dedication, signature, stamp, spreads, autoOpen = true, labels = LABELS }: Props) {
  const pages: Page[] = [
    { left: { kind: 'none' }, right: { kind: 'cover' } },
    { left: { kind: 'endpaper' }, right: { kind: 'title' } },
    ...spreads.map((spread, index): Page => ({
      left: { kind: 'scrap', spread, index },
      right: { kind: 'photo', src: spread.photo },
    })),
  ];
  const last = pages.length - 1;

  const book = useRef<HTMLDivElement>(null);
  const flap = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [turning, setTurning] = useState<Turn | null>(null);
  const tween = useRef<gsap.core.Tween | null>(null);

  // Where the book is, or is going: the page being turned to.
  const position = useRef(0);
  const turn = useCallback(
    (to: number, duration = 0.85, ease = 'pageTurn') => {
      if (to < 0 || to > last || to === position.current) return;
      // A turn while one is under way finishes that one first, as in x-book.
      if (tween.current?.isActive()) tween.current.progress(1);
      setTurning({ from: position.current, to, duration, ease });
      position.current = to;
    },
    [last],
  );

  // A turn has been rendered: the page goes over, and the book slides to keep what is open centred.
  useLayoutEffect(() => {
    if (!turning || !flap.current) return;
    const next = turning.to > turning.from;
    tween.current = gsap.fromTo(
      flap.current,
      { rotationY: 0 },
      {
        rotationY: next ? -180 : 180,
        transformOrigin: next ? 'left center' : 'right center',
        duration: turning.duration,
        ease: turning.ease,
        onComplete: () => {
          setCurrent(turning.to);
          setTurning(null);
        },
      },
    );
    if (turning.from === 0 || turning.to === 0) {
      gsap.to(book.current, { xPercent: turning.to === 0 ? -25 : 0, duration: turning.duration * 1.05, ease: 'power3.inOut' });
    }
  }, [turning]);

  // Closed, the cover sits in the middle.
  useLayoutEffect(() => {
    gsap.set(book.current, { xPercent: -25 });
  }, []);

  useEffect(() => {
    if (!autoOpen || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // After the sweep has uncovered it, closed, as it came out of the gift.
    const call = gsap.delayedCall(1.8, () => turn(1, 1.1));
    return () => void call.kill();
  }, [autoOpen, turn]);

  const shown = turning ? turning.from : current;
  const prev = () => turn(position.current - 1);
  const next = () => turn(position.current + 1);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') next();
      if (event.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const half = (h: Half): ReactNode => {
    switch (h.kind) {
      case 'none':
        return null;
      case 'cover':
        return <img className="pb-cover" src={cover} alt="" draggable={false} />;
      case 'endpaper':
        return <span className="pb-endpaper" />;
      case 'title':
        return (
          <span className="pb-title">
            <span className="pb-title__name">{title}</span>
            <span className="pb-title__rule" />
            <span className="pb-title__for">{dedication}</span>
          </span>
        );
      case 'scrap':
        return <ScrapPage spread={h.spread} index={h.index} stamp={stamp} />;
      case 'photo':
        return (
          <span className="pb-photo-page">
            <img className="pb-photo" src={h.src} alt="" draggable={false} />
            <span className="pb-signature">{signature}</span>
          </span>
        );
    }
  };

  const page = pages[shown];
  const target = turning ? pages[turning.to] : null;
  const lift: Side = turning && turning.to > turning.from ? 'right' : 'left';
  const land: Side = lift === 'right' ? 'left' : 'right';
  const at = turning ? turning.to : shown;
  const caption = at === 0 ? labels.hint : at >= 2 ? `${at - 1} / ${spreads.length}` : '';

  return (
    <div className="pb" data-closed={shown === 0 && !turning ? '' : undefined}>
      <div className="pb-stage">
        <HandNote className="pb-arrow pb-arrow--prev" arrow="before" arrowFlip arrowTurn={-70} onClick={prev} label="Previous page">
          {labels.prev}
        </HandNote>

        <div
          ref={book}
          className="pb-book"
          onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            if (event.clientX < box.left + box.width / 2) prev();
            else next();
          }}
        >
          <div className="pb-half pb-half--left" data-kind={page.left.kind}>
            {half(page.left)}
          </div>
          <div className="pb-half pb-half--right" data-kind={page.right.kind}>
            {half(page.right)}
          </div>
          {turning && target && (
            <>
              <div className={`pb-half pb-half--${lift}`} data-kind={target[lift].kind}>
                {half(target[lift])}
              </div>
              <div ref={flap} className={`pb-flap pb-flap--${lift}`}>
                <div className="pb-face" data-kind={page[lift].kind}>
                  {half(page[lift])}
                </div>
                <div className="pb-face pb-face--back" data-kind={target[land].kind}>
                  {half(target[land])}
                </div>
              </div>
            </>
          )}
          <span className="pb-gutter" aria-hidden="true" />
        </div>

        <HandNote className="pb-arrow pb-arrow--next" arrow="after" arrowTurn={70} onClick={next} label="Next page">
          {labels.next}
        </HandNote>
      </div>

      <p className="pb-caption" aria-live="polite">
        {caption}
      </p>
    </div>
  );
}
