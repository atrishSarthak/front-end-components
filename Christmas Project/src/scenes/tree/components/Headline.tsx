import { useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import './headline.css';

/**
 * The curved "MERRY CHRISTMAS" title from the PreLoader logo sticker experiment:
 * each letter sits in its own mask on an arc, pops up out of it on reveal
 * (see playHeadlineEntrance), and afterwards leans away from the pointer.
 */
export function Headline({ lines }: { lines: readonly string[] }) {
  const ref = useRef<HTMLHeadingElement>(null);

  // Letters wait below their masks until the entrance plays.
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    gsap.set(ref.current!.querySelectorAll('.char'), { yPercent: 130, force3D: false });
  }, []);

  // Poke: letters near the pointer rise, grow and tilt away from it (original values).
  useEffect(() => {
    const headline = ref.current!;
    const chars = Array.from(headline.querySelectorAll<HTMLElement>('.char'));
    let pointer: { x: number; y: number } | null = null;
    let waiting = false;

    function poke() {
      waiting = false;
      if (!pointer || !headline.classList.contains('pokeable')) return;
      const fontSize = parseFloat(getComputedStyle(headline).fontSize);
      const reach = fontSize * 0.8;
      chars.forEach((char) => {
        const box = char.parentElement!.getBoundingClientRect();
        const centerX = box.left + box.width / 2;
        const centerY = box.top + box.height / 2;
        const closeness = gsap.utils.clamp(0, 1, 1 - Math.hypot(pointer!.x - centerX, pointer!.y - centerY) / reach);
        const pull = closeness * closeness * (3 - 2 * closeness);
        const side = gsap.utils.clamp(-1, 1, (pointer!.x - centerX) / (reach * 0.5));
        gsap.to(char, { y: -0.08 * fontSize * pull, rotation: -11 * pull * side, scale: 1 + 0.08 * pull, transformOrigin: '50% 100%', duration: 0.45, ease: 'power3.out', overwrite: 'auto', force3D: false });
      });
    }

    const move = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      if (!waiting) {
        waiting = true;
        requestAnimationFrame(poke);
      }
    };
    const leave = () => {
      pointer = null;
      if (!headline.classList.contains('pokeable')) return;
      gsap.to(chars, { y: 0, rotation: 0, scale: 1, duration: 0.9, ease: 'elastic.out(1, 0.45)', stagger: { each: 0.014, from: 'center' }, overwrite: 'auto', force3D: false });
    };
    headline.addEventListener('pointermove', move);
    headline.addEventListener('pointerleave', leave);
    return () => {
      headline.removeEventListener('pointermove', move);
      headline.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <h1 ref={ref} className="headline" aria-label={lines.join(' ')}>
      {lines.map((line) => (
        <span key={line} className="line" aria-hidden="true" style={{ ['--letters' as string]: line.length }}>
          {[...line].map((letter, index) => (
            <span key={index} className="mask" style={{ ['--i' as string]: index }}>
              <span className="char">{letter === ' ' ? '\u00a0' : letter}</span>
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}

/**
 * The original's title entrance: letters pop up out of their masks in random order.
 * Resolves once every letter has landed.
 */
export function playHeadlineEntrance(delay = 0): Promise<void> {
  const headline = document.querySelector<HTMLElement>('.tree-scene .headline');
  if (!headline) return Promise.resolve();
  const chars = gsap.utils.toArray<HTMLElement>(headline.querySelectorAll('.char'));
  const pokeable = () => headline.classList.add('pokeable');
  if (prefersReducedMotion()) {
    gsap.set(chars, { yPercent: 0 });
    pokeable();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    gsap.to(gsap.utils.shuffle([...chars]), {
      yPercent: 0,
      duration: 0.6,
      stagger: 0.025,
      ease: 'power3.out',
      // Keep letters flat (2D). With GSAP's default, each letter is lifted onto its own GPU
      // layer while it moves and dropped back when it lands, and that re-draw nudges it by a
      // sub-pixel: 14 letters landing at random times read as a flicker. They already sit on
      // the title's own layer, so moving them flat is cheap.
      force3D: false,
      delay,
      onComplete: () => {
        pokeable();
        resolve();
      },
    });
  });
}
