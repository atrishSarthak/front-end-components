import { useEffect, useMemo, useState } from 'react';
import { Atmosphere } from '@/components/Atmosphere';
import { SnowFall } from '@/components/SnowFall';
import { preloadFonts, preloadImages } from '@/lib/preload';
import { Preloader } from '@/scenes/preloader';
import { revealTreeScene, TreeScene, treeSceneAssets } from '@/scenes/tree';

/**
 * boot     - the preloader is on screen (or just hidden); the scene is mounted underneath
 * ready    - the entrance has landed: preloader unmounted, page scrolls, wind and snow run
 *
 * Continuous effects are heavy (the wind redraws the tree through a filter every frame),
 * so they wait until the entrance has fully landed: sweep → headline → wind → snow.
 * Nothing expensive may start while something is still animating in, or it stutters.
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

  // Everything the first scene needs before the preloader lets go of it.
  const sceneReady = useMemo(
    () => Promise.all([preloadImages(treeSceneAssets), preloadFonts(['400 14px "DM Sans"', '500 14px "DM Sans"', '400 24px "Playfair Display"', 'italic 400 24px "Playfair Display"', '900 48px "Sofia Sans"'])]).then(() => undefined),
    [],
  );

  // The entrance has finished: start the wind, then the snow a beat later
  // (so their first-frame costs never share a frame).
  const [effects, setEffects] = useState(false);
  const [snowing, setSnowing] = useState(false);

  useEffect(() => {
    document.body.dataset.phase = phase;
  }, [phase]);

  useEffect(() => {
    if (!effects) return;
    setPhase('ready');
    const timer = window.setTimeout(() => setSnowing(true), 450);
    return () => window.clearTimeout(timer);
  }, [effects]);

  const ready = phase === 'ready';

  return (
    <>
      <Atmosphere />
      <SnowFall paused={!snowing} />
      <TreeScene settled={effects} />
      {!ready && <Preloader sceneReady={sceneReady} onReveal={() => revealTreeScene().then(() => setEffects(true))} />}
    </>
  );
}
