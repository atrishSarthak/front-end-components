import { useEffect } from 'react';
import { SnowFall as SnowFallEngine, type SnowFallOptions } from './snowfall-engine';

type Props = Partial<Omit<SnowFallOptions, 'container'>>;

/**
 * Two fixed canvases: far flakes behind the scene, near flakes in front of it.
 * Defaults match the snow-fall experiment. Re-created only when an option changes.
 */
export function SnowFall({
  density = 0.2,
  speed = 0.6,
  wind = 0.3,
  size = 1.2,
  pointerStrength = 0.3,
  interactive = true,
  backZ = 1,
  frontZ = 3,
  respectReducedMotion = true,
}: Props) {
  useEffect(() => {
    const engine = new SnowFallEngine({ density, speed, wind, size, pointerStrength, interactive, backZ, frontZ, respectReducedMotion });
    engine.back.classList.add('snowfall', 'snowfall--back');
    engine.front.classList.add('snowfall', 'snowfall--front');
    return () => engine.destroy();
  }, [density, speed, wind, size, pointerStrength, interactive, backZ, frontZ, respectReducedMotion]);

  return null;
}
