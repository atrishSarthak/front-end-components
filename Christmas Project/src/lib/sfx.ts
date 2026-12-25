/**
 * Small sound effects (the booth's camera shutter). Browsers only allow sound after a click or
 * key press, so the audio is unlocked on her first one (picking an ornament, the music switch);
 * before that an effect is skipped, silently. Quiet on purpose: a touch under the music.
 */
let ctx: AudioContext | null = null;
const buffers = new Map<string, Promise<AudioBuffer | null>>();

function unlock() {
  ctx ??= new AudioContext();
  void ctx.resume();
}
if (typeof window !== 'undefined') {
  for (const e of ['pointerdown', 'keydown'] as const) window.addEventListener(e, unlock, { capture: true, passive: true });
}

function load(src: string) {
  if (!buffers.has(src)) {
    buffers.set(
      src,
      fetch(src)
        .then((r) => r.arrayBuffer())
        .then((data) => (ctx ?? (ctx = new AudioContext())).decodeAudioData(data))
        .catch(() => null),
    );
  }
  return buffers.get(src)!;
}

/** Fetch an effect ahead of time, so it plays on the beat. */
export const preloadSfx = (src: string) => void load(src);

export function playSfx(src: string, volume = 0.3) {
  if (!ctx || ctx.state !== 'running') return;
  void load(src).then((buffer) => {
    if (!buffer || !ctx) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.buffer = buffer;
    source.connect(gain).connect(ctx.destination);
    source.start();
  });
}
