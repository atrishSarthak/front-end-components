import { useEffect, useMemo, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { scrollPageTo } from '@/lib/smoothScroll';
import './snowScroll.css';

/** The snowball's diameter, px (keep in step with --ball in snowScroll.css). */
const BALL = 20;
/** The ball follows the page on a spring: it rolls on a little after the page stops, then settles. */
const PULL = 0.09;
const DAMPING = 0.78;
/** Puffs of snow while it rolls: at most one per this many ms, only above this speed (px a frame). */
const PUFF_EVERY = 55;
const PUFF_SPEED = 0.6;
/** After the page has been still this long (ms), a note by the ball says there's more below. */
const NUDGE_AFTER = 2600;

/**
 * The page's scrollbar, as a progress bar: a snowball rolls down a faint track on the
 * right as the page scrolls, leaving a trail of snow behind it (the part already seen) and
 * small puffs while it moves. Drag it, or click the track, to go somewhere.
 * When she stops partway, a note appears by the ball after a moment: keep scrolling.
 * Hidden under the preloader and while the page is held still (the opened gift's screens).
 */
export function SnowScroll() {
  const root = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLDivElement>(null);
  const roll = useRef<HTMLSpanElement>(null);
  const trail = useRef<HTMLDivElement>(null);
  const puffs = useRef<HTMLDivElement>(null);
  const nudge = useRef<HTMLSpanElement>(null);
  const dragging = useRef(false);

  // Specks of snow along the trail, placed once.
  const specks = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        top: (i + Math.random()) / 70,
        left: 50 + (Math.random() - 0.5) * 80,
        size: 1.8 + Math.random() * 2.8,
        opacity: 0.5 + Math.random() * 0.5,
      })),
    [],
  );

  useEffect(() => {
    const reduced = prefersReducedMotion();
    let y = 0;
    let velocity = 0;
    let lastPuff = 0;
    let shownState = '';
    let lastTarget = -1;
    let stillSince = performance.now();
    let nudging = false;
    const setNudge = (on: boolean) => {
      if (on === nudging) return;
      nudging = on;
      nudge.current!.dataset.shown = String(on);
    };

    const tick = () => {
      const el = root.current!;
      const held = document.documentElement.style.overflow === 'hidden';
      const state = held ? 'held' : 'live';
      if (state !== shownState) el.dataset.state = shownState = state;
      if (held) return setNudge(false);

      const max = document.documentElement.scrollHeight - window.innerHeight;
      const room = el.clientHeight - BALL;
      const target = max > 0 ? (window.scrollY / max) * room : 0;

      // Still for a while, past the first view and not at the end, with no page cue up (the first
      // view's and the booth's have their own): nudge.
      const now = performance.now();
      if (Math.abs(target - lastTarget) > 0.3) {
        lastTarget = target;
        stillSince = now;
        setNudge(false);
      } else if (now - stillSince > NUDGE_AFTER) {
        setNudge(window.scrollY > window.innerHeight * 0.5 && window.scrollY < max - 40 && !document.querySelector(".scroll-hint[data-shown='true']"));
      }
      if (reduced) {
        velocity = target - y;
        y = target;
      } else {
        velocity = (velocity + (target - y) * PULL) * DAMPING;
        y += velocity;
      }
      if (Math.abs(target - y) < 0.05 && Math.abs(velocity) < 0.02) {
        if (y === target) return;
        y = target;
      }

      ball.current!.style.transform = `translate3d(0, ${y}px, 0)`;
      // Rolling: the ball turns by the distance it has travelled over its radius.
      roll.current!.style.transform = `rotate(${(y / (BALL / 2)) * (180 / Math.PI)}deg)`;
      // The snow it has left behind: the track down to the ball's centre.
      trail.current!.style.clipPath = `inset(0 0 ${Math.max(0, room - y + BALL / 2)}px 0)`;

      if (!reduced && Math.abs(velocity) > PUFF_SPEED && now - lastPuff > PUFF_EVERY) {
        lastPuff = now;
        puff(y, Math.sign(velocity));
      }
    };

    // A little puff of snow kicked up behind the ball, drifting away and melting.
    const puff = (at: number, direction: number) => {
      const p = document.createElement('span');
      const size = 2 + Math.random() * 2.5;
      const x = (Math.random() - 0.5) * 10;
      p.style.cssText = `width:${size}px;height:${size}px;top:${at + BALL / 2 - direction * (BALL / 2)}px;`;
      puffs.current!.append(p);
      p.animate(
        [
          { transform: `translate(${x * 0.3}px, 0) scale(1)`, opacity: 0.9 },
          { transform: `translate(${x}px, ${-direction * (6 + Math.random() * 10)}px) scale(0.4)`, opacity: 0 },
        ],
        { duration: 700 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.3,1)' },
      ).onfinish = () => p.remove();
    };

    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  // Click the track, or drag the ball, to go to that point of the page.
  const go = (event: ReactPointerEvent) => {
    const rect = root.current!.getBoundingClientRect();
    const at = gsap.utils.clamp(0, 1, (event.clientY - rect.top - BALL / 2) / (rect.height - BALL));
    scrollPageTo(at * (document.documentElement.scrollHeight - window.innerHeight), dragging.current ? 0.3 : 0.12);
  };

  return (
    <div
      ref={root}
      className="snow-scroll"
      aria-hidden="true"
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        go(e);
      }}
      onPointerMove={(e) => dragging.current && go(e)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      <div className="snow-scroll__track" />
      <div ref={trail} className="snow-scroll__trail">
        {specks.map((s, i) => (
          <span key={i} style={{ top: `${s.top * 100}%`, left: `${s.left}%`, width: s.size, height: s.size, opacity: s.opacity }} />
        ))}
      </div>
      <div ref={puffs} className="snow-scroll__puffs" />
      <div ref={ball} className="snow-scroll__ball">
        <span ref={roll} />
        <span ref={nudge} className="snow-scroll__nudge" data-shown="false">
          keep scrolling
          <svg viewBox="0 0 12 18" aria-hidden="true">
            <path d="M6 1v15M1.5 11.5 6 16l4.5-4.5" />
          </svg>
        </span>
      </div>
    </div>
  );
}
