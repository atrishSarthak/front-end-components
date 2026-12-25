import { useEffect, useRef, useState } from 'react';
import { HandNote } from '@/components/HandNote';
import './music.css';

const SRC = '/assets/audio/christmas.m4a';
const VOLUME = 0.32;
const KEY = 'music';

/**
 * Soft instrumental Christmas music (a music-box Silent Night, a seamless loop) under the
 * whole site, and the button that turns it on and off. On by default, but browsers only
 * let sound start after a click or key press, so it begins on her first one. The choice is
 * remembered. Played through Web Audio so the loop has no gap; it fades in and out.
 */
/** How long the note pointing at the switch stays, once the site has opened. */
const CUE_MS = 6500;

export function Music({ ready }: { ready: boolean }) {
  const [on, setOn] = useState(() => localStorage.getItem(KEY) !== 'off');
  // A short note by the switch after the preloader: the music is here, and can be turned off.
  const [cue, setCue] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const show = window.setTimeout(() => setCue(true), 900);
    const hide = window.setTimeout(() => setCue(false), 900 + CUE_MS);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [ready]);
  const audio = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null);
  const loading = useRef<Promise<void> | null>(null);

  const start = () => {
    if (!loading.current) {
      loading.current = (async () => {
        const ctx = new AudioContext();
        const gain = ctx.createGain();
        gain.gain.value = 0;
        gain.connect(ctx.destination);
        const data = await (await fetch(SRC)).arrayBuffer();
        const buffer = await ctx.decodeAudioData(data);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain);
        source.start();
        audio.current = { ctx, gain };
      })().catch(() => {
        loading.current = null;
      });
    }
    return loading.current;
  };

  const fade = (to: number, seconds: number) => {
    const a = audio.current;
    if (!a) return;
    const now = a.ctx.currentTime;
    a.gain.gain.cancelScheduledValues(now);
    a.gain.gain.setValueAtTime(a.gain.gain.value, now);
    a.gain.gain.linearRampToValueAtTime(to, now + seconds);
  };

  useEffect(() => {
    localStorage.setItem(KEY, on ? 'on' : 'off');
    if (!on) {
      fade(0, 0.6);
      return;
    }
    // Already allowed to play (she has clicked before): fade back in.
    if (audio.current) {
      void audio.current.ctx.resume();
      fade(VOLUME, 1.5);
      return;
    }
    // Wait for the first click or key press, which lets the browser play sound.
    const go = () => {
      void start()?.then(() => {
        void audio.current?.ctx.resume();
        fade(VOLUME, 3);
      });
    };
    const events = ['pointerdown', 'keydown', 'touchstart'] as const;
    events.forEach((e) => window.addEventListener(e, go, { once: true, capture: true }));
    return () => events.forEach((e) => window.removeEventListener(e, go, { capture: true }));
  }, [on]);

  // Quiet while the tab is hidden.
  useEffect(() => {
    const vis = () => {
      const a = audio.current;
      if (!a) return;
      if (document.hidden) void a.ctx.suspend();
      else if (on) void a.ctx.resume();
    };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, [on]);

  return (
    <>
      <div className="music-cue" data-shown={cue ? '' : undefined} aria-hidden="true">
        <span className="music-cue__spot" />
        <HandNote className="music-cue__note" arrow="after" arrowTurn={-20}>
          click anywhere for music,
          <br />
          turn it on or off here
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
          setOn((v) => !v);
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
