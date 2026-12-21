import { useEffect, useMemo, useState } from 'react';
import { Atmosphere } from '@/components/Atmosphere';
import { SnowFall } from '@/components/SnowFall';
import { preloadFonts, preloadImages } from '@/lib/preload';
import { Preloader } from '@/scenes/preloader';
import { TreeScene, treeSceneAssets } from '@/scenes/tree';

/**
 * Directs the experience. Persistent layers (atmosphere, snow) live here and never
 * remount; scenes mount underneath the preloader so they are ready when uncovered.
 *
 * Flow: preloader → tree → (booth → letter → gift box, coming next).
 */
export function Experience() {
  const [revealed, setRevealed] = useState(false);
  const [preloaderDone, setPreloaderDone] = useState(false);

  // Everything the first scene needs before the preloader lets go of it.
  const sceneReady = useMemo(
    () => Promise.all([preloadImages(treeSceneAssets), preloadFonts(['400 14px "DM Sans"', '500 14px "DM Sans"', '400 24px "Playfair Display"', 'italic 400 24px "Playfair Display"'])]).then(() => undefined),
    [],
  );

  useEffect(() => {
    document.body.dataset.loading = String(!preloaderDone);
  }, [preloaderDone]);

  return (
    <>
      <Atmosphere />
      <SnowFall />
      <TreeScene revealed={revealed} />
      {!preloaderDone && <Preloader sceneReady={sceneReady} onReveal={() => setRevealed(true)} onDone={() => setPreloaderDone(true)} />}
    </>
  );
}
