import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HandNote } from '@/components/HandNote';
import { SweepPanels, sweepTimeline } from '@/components/SceneSweep';
import { site } from '@/config/site';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { lockScroll } from '@/lib/smoothScroll';
import { DecoratedTree } from '@/scenes/tree';
import { GiftBox } from './GiftBox';
import { GiftScreen } from './GiftScreen';
import { buildOpening, focusItem, type ItemId } from './opening';
import './gift.css';
import { track } from '@/lib/track';

/** room: the gift under the tree. open: opened in the middle of the screen. Screens: full-screen pages. */
type View = 'room' | 'opening' | 'open' | 'photos' | 'letter';
type Screen = 'photos' | 'letter';

/** After the sweep starts uncovering the room (it takes about a second), the cue comes in this much later. */
const ARRIVE_CUE_MS = 1600;

type Props = {
  /** The gift has the visitor's attention (anything but the room): the page's snow steps aside. */
  onFocusChange?: (focused: boolean) => void;
};

/**
 * Scene 3: the gift. A room with the decorated tree on the left and a gift at its foot.
 * Clicking the gift brings it to the middle of the screen, seen from above, with the room
 * blurred behind; the lid comes off and three things come out of it: the photo book and
 * the letter open their own screens (through the colour sweep), the bouquet comes forward.
 */
export function GiftScene({ onFocusChange }: Props) {
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const panels = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const opening = useRef<gsap.core.Timeline | null>(null);
  const [view, setView] = useState<View>('room');
  const [screen, setScreen] = useState<Screen | null>(null);
  const [focused, setFocused] = useState<ItemId | null>(null);
  /** The sweep to a screen has finished: its heavier work (the letter's WebGL) can start. */
  const [settled, setSettled] = useState(false);
  const busy = useRef(false);
  const reduced = useReducedMotion();
  // Phones (gift.css has the same breakpoint): the screens come up without the colour sweep,
  // as with reduced motion. The sweep carries the whole 3D gift under a moving mask, which
  // left phones on a red band.
  const [phone] = useState(() => window.matchMedia('(max-width: 760px)').matches);
  const plain = reduced || phone;

  const focus = view !== 'room';
  const focusChange = useRef(onFocusChange);
  focusChange.current = onFocusChange;
  useEffect(() => {
    focusChange.current?.(focus);
    lockScroll(focus);
  }, [focus]);
  useEffect(() => () => lockScroll(false), []);

  // The cue: once the sweep from the booth has uncovered the room (or she is back in the room
  // after closing the gift), a moment later; gone as soon as the gift starts to open.
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const trigger = ScrollTrigger.create({
      trigger: '.booth',
      start: 'bottom bottom',
      onEnter: () => {
        setArrived(true);
        track('gift_room_reached', undefined, true);
      },
      onLeaveBack: () => setArrived(false),
    });
    return () => trigger.kill();
  }, []);
  const [cue, setCue] = useState(false);
  useEffect(() => {
    if (!arrived || view !== 'room') return setCue(false);
    const timer = window.setTimeout(() => setCue(true), ARRIVE_CUE_MS);
    return () => window.clearTimeout(timer);
  }, [arrived, view]);

  // The opening, built once against the box's elements; positions are measured on each play.
  useLayoutEffect(() => {
    const element = pin.current!;
    const ctx = gsap.context(() => {
      opening.current = buildOpening(element, {
        onOpened: () => setView('open'),
        onClosed: () => setView('room'),
      });
    }, element);
    return () => ctx.revert();
  }, []);

  const open = () => {
    if (view !== 'room' || !opening.current) return;
    setView('opening');
    track('gift_opened');
    if (reduced) opening.current.progress(1);
    else opening.current.invalidate().timeScale(1).play();
  };

  const close = useCallback(() => {
    if (view !== 'open' || !opening.current) return;
    // The bouquet goes back to its place first (a second close puts the gift away).
    if (focused) return setFocused(null);
    setView('opening');
    if (reduced) opening.current.progress(0);
    else opening.current.timeScale(1.5).reverse();
  }, [view, focused, reduced]);

  // The bouquet comes forward on its own; anything else puts it back.
  useEffect(() => {
    focusItem(pin.current!, focused, reduced);
  }, [focused, reduced]);

  // While the gift sits open, the letter (its code, three.js, and its paper) is fetched in idle time.
  useEffect(() => {
    if (view !== 'open') return;
    const prepare = () => void import('@/components/EnvelopeLetter').then((m) => m.preparePaperSurface()).catch(() => {});
    // Safari (every browser on an iPhone) has no requestIdleCallback: calling it there threw,
    // and the page went blank as a gift was chosen. A short timer instead.
    if (typeof window.requestIdleCallback !== 'function') {
      const timer = window.setTimeout(prepare, 1200);
      return () => window.clearTimeout(timer);
    }
    const id = window.requestIdleCallback(prepare, { timeout: 3000 });
    return () => window.cancelIdleCallback(id);
  }, [view]);

  const go = (next: Screen) => {
    if (busy.current) return;
    busy.current = true;
    setSettled(false);
    setFocused(null);
    setScreen(next);
    setView(next);
  };

  const back = () => {
    if (busy.current) return;
    busy.current = true;
    // The gift is drawn again underneath, for the screen to peel away from.
    setSettled(false);
    section.current?.removeAttribute('data-settled');
    const sheet = screenRef.current!;
    const element = pin.current!;
    // The gift is back in place underneath; the screen peels away over it.
    gsap.set(element, { clearProps: 'transform,--sweep-curve' });
    element.removeAttribute('data-sweep-sheet');
    if (plain) {
      setScreen(null);
      setView('open');
      busy.current = false;
      return;
    }
    sheet.setAttribute('data-sweep-sheet', '');
    panels.current!.setAttribute('data-active', '');
    sweepTimeline(sheet, gsap.utils.toArray('.scene-sweep__panel', panels.current!), {
      onComplete: () => {
        panels.current?.removeAttribute('data-active');
        setScreen(null);
        setView('open');
        busy.current = false;
      },
    }).play();
  };

  // A screen has mounted underneath: peel the gift away over it.
  useEffect(() => {
    if (!screen || view !== screen) return;
    const element = pin.current!;
    if (plain) {
      busy.current = false;
      setSettled(true);
      return;
    }
    element.setAttribute('data-sweep-sheet', '');
    panels.current!.setAttribute('data-active', '');
    const sweep = sweepTimeline(element, gsap.utils.toArray('.scene-sweep__panel', panels.current!), {
      onComplete: () => {
        panels.current?.removeAttribute('data-active');
        busy.current = false;
        setSettled(true);
      },
    });
    sweep.play();
    return () => void sweep.kill();
  }, [screen, view, plain]);

  // Escape: put the bouquet back, or close the gift.
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (focused) setFocused(null);
      else close();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [focused, close]);

  const choose = (item: ItemId) => {
    if (view !== 'open') return;
    track('gift_item_opened', { item: item === 'book' ? 'photo book' : item === 'bouquet' ? 'flowers' : 'letter' });
    if (item === 'bouquet') setFocused(focused === 'bouquet' ? null : 'bouquet');
    else go(item === 'book' ? 'photos' : 'letter');
  };

  return (
    <section
      ref={section}
      className="gift"
      aria-labelledby="gift-title"
      data-view={view}
      data-cue={cue ? '' : undefined}
      data-settled={settled && screen ? '' : undefined}
    >
      <div ref={pin} className="gift__pin" onClick={() => focused && setFocused(null)}>
        <div className="gift__room">
          <DecoratedTree className="gift__tree" paused={focus} />
          <div className="gift__tree-shadow" aria-hidden="true" />
          <div className="gift__floor-shadow" aria-hidden="true" />
        </div>
        <div className="gift__veil" aria-hidden="true" />

        <div className="gift__intro">
          <p className="gift__eyebrow">{site.gift.eyebrow}</p>
          <h2 id="gift-title" className="gift__title">
            {site.gift.title}
          </h2>
        </div>

        <GiftBox onOpen={open} onChoose={choose} open={view === 'open'} focused={focused} />

        {/* Arriving in the room: the room dims around the gift and a cue says to click it. */}
        <div className="gift__spot" aria-hidden="true" />
        <HandNote className="gift__cue gift__cue--wide" arrow="before" arrowTurn={200} onClick={open}>
          {site.gift.cue}
        </HandNote>
        {/* Phones: above and to the left of the gift, the arrow curling down to it (gift.css shows one or the other). */}
        <HandNote className="gift__cue gift__cue--phone" arrow="after" arrowTurn={105} onClick={open}>
          {site.gift.cue}
        </HandNote>

        <HandNote className="gift__close" arrow="before" arrowFlip arrowTurn={-20} onClick={close} label={site.gift.closeLabel}>
          <span className="gift__close-long">{site.gift.close}</span>
          <span className="gift__close-short">{site.gift.closeShort}</span>
        </HandNote>
      </div>

      {screen && <GiftScreen ref={screenRef} kind={screen} settled={settled} onBack={back} />}
      <SweepPanels ref={panels} />
    </section>
  );
}
