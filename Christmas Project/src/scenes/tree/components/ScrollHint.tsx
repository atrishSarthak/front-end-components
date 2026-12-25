import { useEffect, useState } from 'react';
import './scrollHint.css';

/** How long the first view sits still before the hint appears. */
const DELAY = 2600;

/**
 * A "scroll down" cue over the first view: the view dims a little, a shade rises from the
 * bottom, and a pill with a mouse whose wheel rolls down bobs gently. It appears only if the visitor hasn't
 * scrolled a little after the scene lands, and leaves for good once they do.
 */
export function ScrollHint({ enabled }: { enabled: boolean }) {
  const [shown, setShown] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!enabled || done) return;
    const scrolled = () => window.scrollY > 24;
    const timer = window.setTimeout(() => !scrolled() && setShown(true), DELAY);
    const onScroll = () => {
      if (!scrolled()) return;
      setShown(false);
      setDone(true);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [enabled, done]);

  return (
    <div className="scroll-hint" data-shown={shown} aria-hidden={!shown}>
      <div className="scroll-hint__cue">
        <span className="scroll-hint__bob">
          <span className="scroll-hint__mouse">
            <span className="scroll-hint__wheel" />
          </span>
          <span className="scroll-hint__label">Scroll down</span>
          <span className="scroll-hint__chevrons">
            <span />
            <span />
          </span>
        </span>
      </div>
    </div>
  );
}
