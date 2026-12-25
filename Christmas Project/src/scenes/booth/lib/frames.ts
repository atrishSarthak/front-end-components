/**
 * The booth film as a sequence of still frames, drawn on a canvas as the visitor scrolls
 * (scrubbing a <video> by scroll position is jerky, Safari especially).
 *
 * Every frame of the clip is kept and never zoomed. While the scroll moves, the two frames
 * either side of the position are blended (they are a few px apart, so this reads as
 * motion, not a ghost); when it stops, the film settles on one whole, sharp frame.
 *
 * Watermark filled in from other frames of the clip, compression shimmer taken out
 * (tools/booth/stabilize.py); the desktop set is upscaled 2x with Real-ESRGAN, phones get the native frames. JPEG:
 * Chrome redraws a JPEG frame in a fraction of the time a WebP one takes, which is what
 * keeps scrubbing at full frame rate. 1920px for desktops, 1280px for phones.
 */
import { MOTION, REST } from './frameStats';

export const FRAME_COUNT = 240;

type FrameSet = '1920' | '1280';

const frameSrc = (set: FrameSet, index: number) => `/assets/booth/frames/${set}/${String(index).padStart(3, '0')}.jpg`;

export const pickFrameSet = (): FrameSet => (Math.max(window.innerWidth, window.innerHeight * 0.9) * Math.min(window.devicePixelRatio || 1, 2) > 1500 && window.innerWidth > 760 ? '1920' : '1280');

/** Steps that barely move still get this much scroll (px of motion), so stills never flash past. */
const MOTION_FLOOR = 1;
/** Ease in and out: the first and last EASE_FRAMES steps get up to (1 + EASE) times their share. */
const EASE = 1.4;
const EASE_FRAMES = 26;
/** The flash (from this frame to the end) gets this many times its share, so the photo being taken lingers. */
const FLASH_FROM = 226;
const FLASH_HOLD = 1.8;

const smoothstep = (t: number) => {
  const x = Math.min(Math.max(t, 0), 1);
  return x * x * (3 - 2 * x);
};

/**
 * Where each frame sits along the film's scroll, 0-1. The clip's own pace is uneven (the
 * picture moves 0.3px a frame as it opens and nearly 5px when they turn), so each step
 * gets scroll in proportion to how far the picture moves: the film keeps one steady pace
 * on screen. The ends ease in and out, and the flash lingers.
 */
const STOPS = (() => {
  const stops = [0];
  for (let i = 0; i < FRAME_COUNT - 1; i++) {
    const fromEnd = Math.min(i, FRAME_COUNT - 2 - i);
    const ease = 1 + EASE * (1 - smoothstep(fromEnd / EASE_FRAMES));
    stops.push(stops[i] + Math.max(MOTION[i], MOTION_FLOOR) * ease * (i >= FLASH_FROM ? FLASH_HOLD : 1));
  }
  const total = stops[stops.length - 1];
  return stops.map((stop) => stop / total);
})();

/** The frame (fractional) for a progress 0-1 through the film. */
export function frameAt(progress: number) {
  const p = Math.min(Math.max(progress, 0), 1);
  let low = 0;
  let high = FRAME_COUNT - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (STOPS[mid] <= p) low = mid;
    else high = mid;
  }
  return low + (p - STOPS[low]) / (STOPS[high] - STOPS[low] || 1);
}

/** The sharp, whole frame to come to rest on when the scroll stops at `frame`. */
export const restFrame = (frame: number) => REST[Math.min(Math.max(Math.round(frame), 0), FRAME_COUNT - 1)];

export type Frame = HTMLImageElement;

const frameSize = (frame: Frame) => [frame.naturalWidth, frame.naturalHeight];

/**
 * Loads every frame up front, in order (a few at a time), so scrubbing never waits on
 * the network. (Pre-decoding a window of ImageBitmaps was tried: it crashed Chrome's
 * GPU process on long back-and-forth scrubs, so frames stay plain images.)
 */
export class FrameSequence {
  private readonly images: (HTMLImageElement | null)[] = Array(FRAME_COUNT).fill(null);
  private started = false;
  private disposed = false;

  constructor(
    private readonly set: FrameSet,
    private readonly onLoad: (index: number) => void,
  ) {}

  /** First frame first (it is on screen the moment the curtains part), then the rest in order. */
  load() {
    if (this.started) return;
    this.started = true;
    let next = 1;
    const fetchFrame = (index: number): Promise<void> =>
      new Promise((resolve) => {
        const image = new Image();
        image.decoding = 'async';
        image.src = frameSrc(this.set, index);
        image
          .decode()
          .then(() => {
            if (this.disposed) return;
            this.images[index] = image;
            this.onLoad(index);
          })
          .catch(() => undefined)
          .finally(resolve);
      });
    const worker = async () => {
      while (next < FRAME_COUNT) await fetchFrame(next++);
    };
    void fetchFrame(0).then(() => Promise.all(Array.from({ length: 6 }, worker)));
  }

  /** The frame for `index`, or the closest loaded one (so a fast scroll never shows a blank). */
  nearest(index: number): Frame | null {
    for (let offset = 0; offset < FRAME_COUNT; offset++) {
      const before = this.images[index - offset];
      if (before) return before;
      const after = this.images[index + offset];
      if (after) return after;
    }
    return null;
  }

  dispose() {
    this.disposed = true;
  }
}

/** On portrait screens the film shows this share of its width, so both friends fit. */
const PORTRAIT_VISIBLE_WIDTH = 0.5;
/** Horizontal centre of the action in the frame (the two friends). */
const FOCUS_X = 0.52;

/**
 * Where a frame sits on the canvas. Landscape screens: full bleed, like object-fit: cover.
 * Portrait screens: a band across the middle wide enough for both friends; the space
 * above and below is filled by the ambient glow (see drawAmbient).
 */
export function frameRect(canvasWidth: number, canvasHeight: number, imageWidth: number, imageHeight: number) {
  const cover = Math.max(canvasWidth / imageWidth, canvasHeight / imageHeight);
  const scale = canvasHeight > canvasWidth ? Math.min(cover, canvasWidth / (imageWidth * PORTRAIT_VISIBLE_WIDTH)) : cover;
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  const x = Math.min(0, Math.max(canvasWidth - width, canvasWidth / 2 - width * FOCUS_X));
  return { x, y: (canvasHeight - height) / 2, width, height, banded: height < canvasHeight - 1 };
}

/** Draws one frame (or blends a second one over it with `alpha`). */
export function drawFrame(ctx: CanvasRenderingContext2D, image: Frame, alpha = 1) {
  const [w, h] = frameSize(image);
  const r = frameRect(ctx.canvas.width, ctx.canvas.height, w, h);
  ctx.globalAlpha = alpha;
  ctx.drawImage(image, r.x, r.y, r.width, r.height);
  ctx.globalAlpha = 1;
  return r;
}

/** Feathers the band's top and bottom edges into the ambient glow behind it. */
export function featherBand(ctx: CanvasRenderingContext2D, top: number, height: number) {
  const feather = height * 0.16;
  ctx.globalCompositeOperation = 'destination-out';
  for (const [from, to] of [
    [top, top + feather],
    [top + height, top + height - feather],
  ]) {
    const gradient = ctx.createLinearGradient(0, from, 0, to);
    gradient.addColorStop(0, 'rgba(0,0,0,1)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, Math.min(from, to), ctx.canvas.width, feather);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** A tiny cover-fit copy of the frame; stretched by CSS it reads as a soft glow of the scene. */
export function drawAmbient(ctx: CanvasRenderingContext2D, image: Frame) {
  const { width, height } = ctx.canvas;
  const [w, h] = frameSize(image);
  const scale = Math.max(width / w, height / h);
  ctx.drawImage(image, (width - w * scale) / 2, (height - h * scale) / 2, w * scale, h * scale);
}
