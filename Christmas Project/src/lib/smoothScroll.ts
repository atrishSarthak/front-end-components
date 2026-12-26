import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);
// Phones: the address bar showing or hiding resizes the screen; re-measuring every scene
// then (mid-scroll, or as the gift opens) jumps the page. Touch-only devices ignore it.
ScrollTrigger.config({ ignoreMobileResize: true });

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

/**
 * Smooth scrolling for a scrolling element of its own (the letter screen), on GSAP's
 * ticker like the page's. Wheel events anywhere in `events` scroll it, so a stage held in
 * place (position: fixed) inside it still scrolls it. Returns a stop function.
 */
export function smoothScrollElement(wrapper: HTMLElement, events: HTMLElement = wrapper) {
  const instance = new Lenis({
    wrapper,
    content: wrapper.firstElementChild as HTMLElement,
    eventsTarget: events,
    lerp: 0.085,
    wheelMultiplier: 0.9,
    // Touch is driven here too: what scrolls inside (the letter's stage) is position: fixed,
    // and a native swipe on a fixed element scrolls the page behind, never this box.
    syncTouch: true,
    touchMultiplier: 1.4,
  });
  const tick = (time: number) => instance.raf(time * 1000);
  gsap.ticker.add(tick);
  return () => {
    gsap.ticker.remove(tick);
    instance.destroy();
  };
}

/** Scrolls the page to `y`: smoothly through Lenis when it runs (gliding at `lerp`), else at once. */
export function scrollPageTo(y: number, lerp = 0.18) {
  if (lenis) lenis.scrollTo(y, { lerp });
  else window.scrollTo({ top: y, behavior: 'instant' });
}
