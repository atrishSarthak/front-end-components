import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import './topProgress.css';

/**
 * Phones only (CSS hides it on larger screens, which keep the snowball): how far down the
 * page she is, as a thin bar across the top. Hidden while the page is held (the gift's screens).
 */
export function TopProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let last = -1;
    let held = false;
    const tick = () => {
      const el = bar.current!;
      const nowHeld = document.documentElement.style.overflow === 'hidden';
      if (nowHeld !== held) el.parentElement!.toggleAttribute('data-held', (held = nowHeld));
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (Math.abs(p - last) < 0.0005) return;
      last = p;
      el.style.transform = `scaleX(${p})`;
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);
  return (
    <div className="top-progress" aria-hidden="true">
      <div ref={bar} className="top-progress__bar" />
    </div>
  );
}
