import { useEffect, useRef, useState } from 'react';
import { HandNote } from '@/components/HandNote';
import './music.css';
import { track } from '@/lib/track';

const SRC = '/assets/audio/christmas.m4a';
const VOLUME = 0.35;
/** How long the note pointing at the switch stays, once the site has opened. */
const CUE_MS = 2000;

/**
 * Christmas music under the whole site (public/assets/audio, a static file, so it works the
 * same deployed), and the switch that turns it on and off. Off by default: a note after the
 * preloader points at the switch. Each visit starts with it off. It streams (an audio element, so
 * it starts at once rather than after the whole file has downloaded), loops, fades in and
 * out, and goes quiet while the tab is hidden.
 */
export function Music({ ready }: { ready: boolean }) {
  // Always starts off: browsers block sound until a click, so a remembered 'on' would show
  // the switch on while nothing plays (and the first click would turn it off).
  const [on, setOn] = useState(false);
  const [cue, setCue] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const fading = useRef(0);

  useEffect(() => {
    if (!ready) return;
    const show = window.setTimeout(() => setCue(true), 900);
    const hide = window.setTimeout(() => setCue(false), 900 + CUE_MS);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [ready]);

  const element = () => {
    if (!audio.current) {
      const a = new Audio(SRC);
      a.loop = true;
      a.preload = 'auto';
      a.volume = 0;
      audio.current = a;
    }
    return audio.current;
  };

  const fade = (to: number, ms: number, done?: () => void) => {
    const a = audio.current;
    if (!a) return;
    cancelAnimationFrame(fading.current);
    const from = a.volume;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      a.volume = from + (to - from) * k;
      if (k < 1) fading.current = requestAnimationFrame(step);
      else done?.();
    };
    fading.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    if (!on) {
      fade(0, 600, () => audio.current?.pause());
      return;
    }
    let started = false;
    const play = () => {
      if (started) return;
      void element()
        .play()
        .then(() => {
          started = true;
          fade(VOLUME, 2000);
        })
        .catch(() => undefined);
    };
    // Turned on by her click on the switch, so the browser lets it play.
    play();
  }, [on]);

  useEffect(() => {
    const vis = () => {
      const a = audio.current;
      if (!a || !on) return;
      if (document.hidden) a.pause();
      else void a.play().catch(() => undefined);
    };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, [on]);

  return (
    <>
      <div className="music-cue" data-shown={cue ? '' : undefined} aria-hidden="true">
        <span className="music-cue__spot" />
        <HandNote className="music-cue__note" arrow="after" arrowTurn={-20}>
          some Christmas music?
          <br />
          turn it on here
        </HandNote>
      </div>
      <button
        type="button"
        className="music"
        data-on={on ? '' : undefined}
        aria-pressed={on}
        aria-label={on ? 'Turn music off' : 'Turn music on'}
        onClick={() => {
          setCue(false);
          setOn((v) => {
            track('music_switched', { on: !v });
            return !v;
          });
        }}
      >
        <span className="music__bars" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </span>
        <span className="music__label">{on ? 'music on' : 'music off'}</span>
      </button>
    </>
  );
}
