import { useEffect, useState } from 'react';
import './scrollHint.css';

/** How long the page sits still before the hint appears. */
const DELAY = 2600;

type Props = {
  /** The hint may show (its scene is on screen and settled). */
  active: boolean;
  /** Show only until the visitor first scrolls past the top, then never again (the first view). */
  once?: boolean;
};

/**
 * A quiet "scroll down" cue: a shade rises from the bottom of the screen, with a mouse whose
 * wheel rolls down, bobbing gently. It appears once the page has been still for a moment
 * and leaves as soon as the visitor scrolls (with `once`, for good).
 */
export function ScrollHint({ active, once = false }: Props) {
  const [shown, setShown] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!active || done) {
      setShown(false);
      return;
    }
    const pastTop = () => window.scrollY > 24;
    let timer = 0;
    const arm = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setShown(!(once && pastTop())), DELAY);
    };
    const onScroll = () => {
      if (once) {
        if (!pastTop()) return;
        setShown(false);
        setDone(true);
        return;
      }
      setShown(false);
      arm();
    };
    arm();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [active, done, once]);

  return (
    <div className="scroll-hint" data-active={active} data-shown={shown} aria-hidden={!shown}>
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
