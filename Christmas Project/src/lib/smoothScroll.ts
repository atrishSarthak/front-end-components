import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;

/**
 * Inertial page scrolling (Lenis), driven by GSAP's ticker so scroll-scrubbed scenes and
 * the scroll position advance in the same frame. This is what makes the booth film
 * glide instead of stepping with each wheel notch. Touch keeps native scrolling.
 * Returns a stop function.
 */
export function startSmoothScroll() {
  const instance = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
  lenis = instance;
  instance.on('scroll', ScrollTrigger.update);
  const tick = (time: number) => instance.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    instance.destroy();
    if (lenis === instance) lenis = null;
  };
}

/** Holds the page still (the opened gift, its screens), smooth scrolling or not. */
export function lockScroll(locked: boolean) {
  document.documentElement.style.overflow = locked ? 'hidden' : '';
  if (locked) lenis?.stop();
  else lenis?.start();
}
