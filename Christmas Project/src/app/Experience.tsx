import { useEffect, useMemo, useState } from 'react';
import { Atmosphere } from '@/components/Atmosphere';
import { Music } from '@/components/Music';
import { SceneSweep } from '@/components/SceneSweep';
import { ScrollHint } from '@/components/ScrollHint';
import { SnowFall } from '@/components/SnowFall';
import { SnowScroll } from '@/components/SnowScroll';
import { TopProgress } from '@/components/TopProgress';
import { preloadFonts, preloadImages } from '@/lib/preload';
import { startSmoothScroll } from '@/lib/smoothScroll';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { BoothScene } from '@/scenes/booth';
import { GiftScene } from '@/scenes/gift';
import { Preloader } from '@/scenes/preloader';
import { revealTreeScene, TreeScene, treeSceneAssets } from '@/scenes/tree';
import { track } from '@/lib/track';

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
 * Flow: preloader → tree → booth → colour sweep → gift room (the gift opens to the photo
 * book and letter screens, placeholders for now).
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
  // The booth film is on screen: the page's snow steps aside (it would fall "inside" the booth).
  const [film, setFilm] = useState(false);
  // The gift is open (or one of its screens is up): the snow steps aside there too.
  const [giftFocus, setGiftFocus] = useState(false);

  useEffect(() => {
    document.body.dataset.phase = phase;
    if (phase === 'ready') track('site_opened', undefined, true);
  }, [phase]);

  useEffect(() => {
    if (!effects) return;
    setPhase('ready');
    const timer = window.setTimeout(() => setSnowing(true), 450);
    return () => window.clearTimeout(timer);
  }, [effects]);

  const ready = phase === 'ready';

  // Smooth scrolling once the page can scroll (never under the preloader, never for reduced motion).
  useEffect(() => {
    if (!ready || prefersReducedMotion()) return;
    return startSmoothScroll();
  }, [ready]);

  return (
    <>
      <Atmosphere />
      <SnowFall paused={!snowing || film || giftFocus} />
      <TreeScene settled={effects} />
      <BoothScene enabled={ready} onFilmChange={setFilm} />
      {/* Inside the booth (curtains open, the film on screen): if she stops, the same cue as the first view. */}
      <ScrollHint active={film} />
      <SceneSweep from=".booth" sheet=".booth__pin" to=".gift" />
      <GiftScene onFocusChange={setGiftFocus} />
      <SnowScroll />
      <TopProgress />
      <Music ready={phase === 'ready'} />
      {!ready && <Preloader sceneReady={sceneReady} onReveal={() => revealTreeScene().then(() => setEffects(true))} />}
    </>
  );
}
