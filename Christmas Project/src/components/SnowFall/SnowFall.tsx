import { useEffect, useRef } from 'react';
import { SnowFall as SnowFallEngine, type SnowFallOptions } from './snowfall-engine';
import './snowfall.css';

type Props = Partial<Omit<SnowFallOptions, 'container'>> & {
  /** While paused nothing is drawn, so it costs nothing under the preloader. Unpausing fades the snow in. */
  paused?: boolean;
};

/**
 * Two fixed canvases: far flakes behind the scene, near flakes in front of it.
 * Defaults match the snow-fall experiment, except a gentler cursor push (0.12, was 0.3).
 * Re-created only when an option changes.
 */
export function SnowFall({
  paused = false,
  density = 0.2,
  speed = 0.6,
  wind = 0.3,
  size = 1.2,
  pointerStrength = 0.12,
  interactive = true,
  backZ = 1,
  frontZ = 3,
  respectReducedMotion = true,
}: Props) {
  const engine = useRef<SnowFallEngine | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const snow = new SnowFallEngine({ density, speed, wind, size, pointerStrength, interactive, backZ, frontZ, respectReducedMotion });
    for (const canvas of [snow.back, snow.front]) canvas.classList.add('snowfall');
    if (pausedRef.current) snow.stop();
    engine.current = snow;
    return () => {
      snow.destroy();
      engine.current = null;
    };
  }, [density, speed, wind, size, pointerStrength, interactive, backZ, frontZ, respectReducedMotion]);

  useEffect(() => {
    const snow = engine.current;
    if (!snow) return;
    const reduce = respectReducedMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (paused) snow.stop();
    else if (!reduce) snow.start();
    for (const canvas of [snow.back, snow.front]) canvas.classList.toggle('is-visible', !paused);
  }, [paused, respectReducedMotion]);

  return null;
}
