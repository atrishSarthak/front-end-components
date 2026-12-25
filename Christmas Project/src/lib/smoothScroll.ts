import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);

/**
 * Inertial page scrolling (Lenis), driven by GSAP's ticker so scroll-scrubbed scenes and
 * the scroll position advance in the same frame. This is what makes the booth film
 * glide instead of stepping with each wheel notch. Touch keeps native scrolling.
 * Returns a stop function.
 */
export function startSmoothScroll() {
  const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
}
