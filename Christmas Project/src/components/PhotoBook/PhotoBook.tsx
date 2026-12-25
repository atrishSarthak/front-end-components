import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { HandNote } from '@/components/HandNote';
import type { BookSpread } from '@/config/photoBook';
import { ScrapPage } from './ScrapPage';
import './photoBook.css';
import { track } from '@/lib/track';

gsap.registerPlugin(CustomEase);
CustomEase.create('pageTurn', '.42,.05,.25,1');

type Props = {
  cover: string;
  title: string;
  subtitle: string;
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
  | { kind: 'photo'; src: string; stickers?: BookSpread['stickers'] };
type Page = { left: Half; right: Half };
type Turn = { from: number; to: number; duration: number; ease: string };

const LABELS = { prev: 'back', next: 'next', hint: 'open it' };

/**
 * The edges of `count` sheets under a page, as box shadows stepping out to one side
 * (`side` -1 left, 1 right) and down: paper, with a darker line between sheets.
 */
function stack(count: number, side: -1 | 1) {
  const sheets = Math.min(7, Math.max(1, Math.round(count * 1.2)));
  const layers: string[] = [];
  for (let i = 1; i <= sheets; i++) {
    const x = side * i * 1.6;
    const y = i * 1.3;
    layers.push(`${x}px ${y}px 0 ${i % 2 ? '#ecdcb6' : '#d8c497'}`);
  }
  // The last sheet's darker edge, then the cover board (burgundy cloth) a little bigger than the paper.
  layers.push(`${side * (sheets * 1.6 + 1.5)}px ${sheets * 1.3 + 1.5}px 0 #bfa97c`);
  layers.push(`${side * 7}px 4px 0 7px #173a24`);
  return layers.join(', ');
}

/**
 * A photo book whose pages turn, after x-book by Hank-D-Tank: its sketchbook spreads
 * (a collage on the left page, one picture on the right) and its page that turns over
 * in 3D with GSAP. It starts closed, the cover alone in the middle as it came out of the
 * gift; opened, it slides over so the spread is centred. Click a page, the arrows, or
 * use the arrow keys.
 */
export function PhotoBook({ cover, title, subtitle, stamp, spreads, autoOpen = true, labels = LABELS }: Props) {
  const pages: Page[] = [
    { left: { kind: 'none' }, right: { kind: 'cover' } },
    { left: { kind: 'endpaper' }, right: { kind: 'title' } },
    ...spreads.map((spread, index): Page => ({
      left: { kind: 'scrap', spread, index },
      right: { kind: 'photo', src: spread.photo, stickers: spread.photoStickers },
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
      track('photobook_page', { page: to });
      if (to === last) track('photobook_finished', undefined, true);
    },
    [last],
  );

  // A turn has been rendered: the page goes over, and the book slides to keep what is open centred.
  useLayoutEffect(() => {
    if (!turning || !flap.current) return;
    const next = turning.to > turning.from;
    const page = flap.current;
    const bookEl = book.current!;
    tween.current = gsap.fromTo(
      page,
      { rotationY: 0, z: 0 },
      {
        rotationY: next ? -180 : 180,
        transformOrigin: next ? 'left center' : 'right center',
        duration: turning.duration,
        ease: turning.ease,
        // The light on the turning page and the shadows it casts, from how far over it is
        // (0 flat where it was, 1 flat where it lands): its face darkens as it turns edge-on
        // to the light, it lifts off the paper as it goes, the page it uncovers comes out of
        // its shadow and the one it lands on goes into it.
        onUpdate: () => {
          const t = Math.abs(gsap.getProperty(page, 'rotationY') as number) / 180;
          const edge = Math.sin(t * Math.PI);
          gsap.set(page, { z: edge * 26 });
          page.style.setProperty('--front', String(Math.min(1, t * 2) * 0.32));
          page.style.setProperty('--back', String(Math.min(1, (1 - t) * 2) * 0.32));
          bookEl.style.setProperty('--uncover', String(Math.max(0, 1 - t * 2.2) * 0.32));
          bookEl.style.setProperty('--cover', String(Math.max(0, t * 2 - 1) * 0.34));
        },
        onComplete: () => {
          bookEl.style.removeProperty('--uncover');
          bookEl.style.removeProperty('--cover');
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
            <span className="pb-title__for">{subtitle}</span>
          </span>
        );
      case 'scrap':
        return <ScrapPage spread={h.spread} index={h.index} stamp={stamp} />;
      case 'photo':
        return (
          <span className="pb-photo-page">
            <img className="pb-photo" src={h.src} alt="" draggable={false} />
            {h.stickers?.map((s, i) => (
              <img
                key={i}
                className="pb-sticker"
                src={s.src}
                alt=""
                draggable={false}
                style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.size}%`, rotate: `${s.rotate}deg` }}
              />
            ))}
          </span>
        );
    }
  };

  const page = pages[shown];
  const target = turning ? pages[turning.to] : null;
  const lift: Side = turning && turning.to > turning.from ? 'right' : 'left';
  const land: Side = lift === 'right' ? 'left' : 'right';
  const at = turning ? turning.to : shown;
  const under = (side: Side): Half => (turning && target && side === lift ? target[lift] : page[side]);
  const caption = at === 0 ? labels.hint : at >= 2 ? `${at - 1} / ${spreads.length}` : '';
  // The pages already read lie under the left page, those to come under the right: their
  // edges show along the outside and the foot of each side (more of them, a thicker block).
  const stacks = {
    '--stack-left': stack(at <= 1 ? 1 : at, -1),
    '--stack-right': stack(Math.max(1, last - at + 1), 1),
  } as CSSProperties;

  return (
    <div className="pb" data-closed={shown === 0 && !turning ? '' : undefined} data-last={at === last ? '' : undefined} style={stacks}>
      <div className="pb-stage">
        <HandNote className="pb-arrow pb-arrow--prev" arrow="before" arrowFlip arrowTurn={-70} onClick={prev} label="Previous page">
          {labels.prev}
        </HandNote>

        {/* Seen as it lies in front of you: tipped back and turned a touch. */}
        <div className="pb-tilt">
          <div
            ref={book}
            className="pb-book"
            onClick={(event) => {
              const box = event.currentTarget.getBoundingClientRect();
              if (event.clientX < box.left + box.width / 2) prev();
              else next();
            }}
          >
            {/* Under a turning page, its side already shows what the turn uncovers (not the page
              being turned, which is on the flap), so nothing is ever drawn twice. */}
            <div className="pb-half pb-half--left" data-kind={under('left').kind}>
              {half(under('left'))}
            </div>
            <div className="pb-half pb-half--right" data-kind={under('right').kind}>
              {half(under('right'))}
            </div>
            {turning && target && (
              <>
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
