import { useEffect, useMemo, useState } from 'react';
import { Atmosphere } from '@/components/Atmosphere';
import { SnowFall } from '@/components/SnowFall';
import { preloadFonts, preloadImages } from '@/lib/preload';
import { Preloader } from '@/scenes/preloader';
import { TreeScene, treeSceneAssets } from '@/scenes/tree';

/**
 * boot   - the preloader is on screen; the scene is mounted and loading underneath
 * ready  - the preloader is gone; continuous effects (snow, wind) start
 *
 * Nothing that repaints the whole page may change during the sweep, or it stutters.
 */
type Phase = 'boot' | 'ready';

/**
 * Directs the experience. Persistent layers (atmosphere, snow) live here and never
 * remount; scenes mount underneath the preloader so they are ready when uncovered.
 *
 * Flow: preloader → tree → (booth → letter → gift box, coming next).
 */
export function Experience() {
  const [phase, setPhase] = useState<Phase>('boot');
  const [revealed, setRevealed] = useState(false);

  // Everything the first scene needs before the preloader lets go of it.
  const sceneReady = useMemo(
    () => Promise.all([preloadImages(treeSceneAssets), preloadFonts(['400 14px "DM Sans"', '500 14px "DM Sans"', '400 24px "Playfair Display"', 'italic 400 24px "Playfair Display"'])]).then(() => undefined),
    [],
  );

  // Snow starts a beat after the wind, so the two first-frame costs never share a frame.
  const [snowing, setSnowing] = useState(false);

  useEffect(() => {
    document.body.dataset.phase = phase;
    if (phase !== 'ready') return;
    const timer = window.setTimeout(() => setSnowing(true), 450);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const ready = phase === 'ready';

  return (
    <>
      <Atmosphere />
      <SnowFall paused={!snowing} />
      <TreeScene revealed={revealed} settled={ready} />
      {!ready && <Preloader sceneReady={sceneReady} onReveal={() => setRevealed(true)} onDone={() => setPhase('ready')} />}
    </>
  );
}
