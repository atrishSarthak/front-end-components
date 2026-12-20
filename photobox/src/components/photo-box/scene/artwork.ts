import * as THREE from "three";
import type { Frame, Letter, Strip } from "../types";

const HAND = '"Nothing You Could Do"';
const TYPED = '"Courier Prime"';
const PX_PER_CM = 100;
const INK = "rgba(30, 32, 60, 0.9)";

/** Sizes in centimetres: a 2 x 6 inch booth strip and an A6 card. */
export const STRIP = { width: 5.1, height: 15.2 } as const;
export const CARD = { width: 14.8, height: 10.5 } as const;
export const TAG = { width: 6.4, height: 3.2, hole: 0.55 } as const;
const FRAME = { left: 0.35, top: 0.4, width: 4.4, height: 3.15, gap: 0.25 } as const;

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext("2d")! };
}

function toTexture(canvas: HTMLCanvasElement, anisotropy: number) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

function random(seed: number) {
  let s = seed * 7919 + 17;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Soft mottling, so blank paper is never one flat value. */
function mottle(ctx: CanvasRenderingContext2D, width: number, height: number, seed: number, strength = 0.035) {
  const next = random(seed);
  for (let i = 0; i < 26; i++) {
    const r = (0.15 + next() * 0.35) * width;
    const x = next() * width, y = next() * height;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = next() > 0.5 ? "255,252,242" : "120,96,60";
    g.addColorStop(0, `rgba(${tone},${strength})`);
    g.addColorStop(1, `rgba(${tone},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > width) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

export const loadFonts = () =>
  Promise.all([document.fonts.load(`40px ${HAND}`), document.fonts.load(`40px ${TYPED}`), document.fonts.load(`bold 40px ${TYPED}`)]);

const images = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string) {
  let loading = images.get(src);
  if (!loading) {
    const image = new Image();
    image.src = src;
    loading = image.decode().then(() => image);
    images.set(src, loading);
  }
  return loading;
}

/** Four frames as a booth prints them: flash falling off at the corners, a date line underneath. */
export async function drawStrip(strip: Strip, stamp: string, anisotropy: number, seed: number) {
  const w = STRIP.width * PX_PER_CM, h = STRIP.height * PX_PER_CM;
  const { canvas, ctx } = surface(w, h);
  ctx.fillStyle = "#f5f3ef";
  ctx.fillRect(0, 0, w, h);
  mottle(ctx, w, h, seed);
  const mono = strip.tone !== "color";
  const frames = await Promise.all(
    strip.frames.slice(0, 4).map(async (entry: Frame) => {
      const frame = typeof entry === "string" ? { src: entry } : entry;
      return { frame, image: await loadImage(frame.src) };
    }),
  );
  frames.forEach(({ frame, image }, i) => {
    const x = FRAME.left * PX_PER_CM, y = (FRAME.top + i * (FRAME.height + FRAME.gap)) * PX_PER_CM;
    const fw = FRAME.width * PX_PER_CM, fh = FRAME.height * PX_PER_CM;
    const scale = Math.max(fw / image.width, fh / image.height) * Math.max(1, frame.zoom ?? 1);
    const sw = fw / scale, sh = fh / scale;
    const sx = THREE.MathUtils.clamp((frame.x ?? 0.5) * image.width - sw / 2, 0, image.width - sw);
    const sy = THREE.MathUtils.clamp((frame.y ?? 0.5) * image.height - sh / 2, 0, image.height - sh);
    ctx.filter = mono ? "grayscale(1) contrast(1.15) brightness(1.04)" : "saturate(0.92) contrast(0.97)";
    ctx.drawImage(image, sx, sy, sw, sh, x, y, fw, fh);
    ctx.filter = "none";
    const falloff = ctx.createRadialGradient(x + fw / 2, y + fh * 0.45, fh * 0.25, x + fw / 2, y + fh / 2, fw * 0.75);
    falloff.addColorStop(0, "rgba(0,0,0,0)");
    falloff.addColorStop(1, "rgba(0,0,0,0.26)");
    ctx.fillStyle = falloff;
    ctx.fillRect(x, y, fw, fh);
    ctx.globalCompositeOperation = "lighten";
    ctx.fillStyle = "#1c1a19";
    ctx.fillRect(x, y, fw, fh);
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = mono ? "#f8f3ea" : "#fff8ee";
    ctx.fillRect(x, y, fw, fh);
    ctx.globalCompositeOperation = "source-over";
  });
  const footer = (FRAME.top + 4 * FRAME.height + 3 * FRAME.gap) * PX_PER_CM;
  ctx.fillStyle = "rgba(48,44,44,0.85)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `bold 24px ${TYPED}`;
  ctx.letterSpacing = "5px";
  ctx.fillText(stamp.toUpperCase(), w / 2, (footer + h) / 2 - 6, w - 50);
  return toTexture(canvas, anisotropy);
}

export function drawStripBack(strip: Strip, index: number, anisotropy: number) {
  const w = STRIP.width * PX_PER_CM, h = STRIP.height * PX_PER_CM;
  const { canvas, ctx } = surface(w, h);
  ctx.fillStyle = "#eeebe5";
  ctx.fillRect(0, 0, w, h);
  mottle(ctx, w, h, index + 60);
  // The paper maker's print, barely there.
  ctx.save();
  ctx.fillStyle = "rgba(105,105,118,0.07)";
  ctx.font = `18px ${TYPED}`;
  ctx.rotate(-0.45);
  for (let y = -200; y < h + 400; y += 70) {
    for (let x = -800; x < w + 400; x += 260) ctx.fillText("photo booth paper", x + (y % 140 ? 130 : 0), y);
  }
  ctx.restore();
  if (strip.note) {
    ctx.save();
    ctx.translate(w * 0.42, h * 0.93);
    ctx.rotate(-Math.PI / 2 + 0.02);
    ctx.fillStyle = "rgba(28,40,108,0.85)";
    let size = 62;
    do ctx.font = `${size}px ${HAND}`;
    while (ctx.measureText(strip.note).width > h * 0.84 && (size -= 3) > 30);
    ctx.fillText(strip.note, 0, 0);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(w * 0.84, h * 0.07);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "rgba(70,70,76,0.55)";
  ctx.font = `40px ${HAND}`;
  ctx.textAlign = "right";
  ctx.fillText(String(index + 1), 0, 0);
  ctx.restore();
  return toTexture(canvas, anisotropy);
}

/** The card on top: a printed greeting and the sender's own words. */
export function drawCard({ to, from, message }: Letter, anisotropy: number) {
  const w = CARD.width * PX_PER_CM, h = CARD.height * PX_PER_CM;
  const { canvas, ctx } = surface(w, h);
  ctx.fillStyle = "#f2ebdc";
  ctx.fillRect(0, 0, w, h);
  mottle(ctx, w, h, 7);
  ctx.fillStyle = "#8e2b23";
  ctx.textAlign = "center";
  ctx.font = `30px Georgia, "Times New Roman", serif`;
  ctx.letterSpacing = "10px";
  ctx.fillText("MERRY CHRISTMAS", w / 2 + 5, 108);
  ctx.letterSpacing = "0px";
  ctx.fillRect(w / 2 - 50, 134, 100, 2);

  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  const top = 300, bottom = h - 190, width = w - 250;
  let size = 58, lines: string[] = [];
  for (; size > 30; size -= 2) {
    ctx.font = `${size}px ${HAND}`;
    lines = wrap(ctx, message, width);
    if (lines.length * size * 1.3 <= bottom - top) break;
  }
  ctx.save();
  ctx.translate(120, 0);
  ctx.rotate(-0.012);
  ctx.font = `${size * 1.12}px ${HAND}`;
  ctx.fillText(`Dear ${to},`, 0, 226);
  ctx.font = `${size}px ${HAND}`;
  lines.forEach((line, i) => ctx.fillText(line, i % 3 ? 4 : 0, top + i * size * 1.3));
  ctx.restore();
  ctx.textAlign = "right";
  ctx.font = `${size * 1.12}px ${HAND}`;
  ctx.fillText(`love, ${from}`, w - 130, h - 100);
  return toTexture(canvas, anisotropy);
}

export function drawCardBack(anisotropy: number) {
  const w = CARD.width * PX_PER_CM, h = CARD.height * PX_PER_CM;
  const { canvas, ctx } = surface(w, h);
  ctx.fillStyle = "#efe7d7";
  ctx.fillRect(0, 0, w, h);
  mottle(ctx, w, h, 8);
  return toTexture(canvas, anisotropy);
}

/** Brown kraft card, fibres and all. */
export function drawTag({ to, from }: Letter, anisotropy: number) {
  const w = 1024, h = 512;
  const { canvas, ctx } = surface(w, h);
  ctx.fillStyle = "#b28a5c";
  ctx.fillRect(0, 0, w, h);
  const next = random(3);
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 2600; i++) {
    const x = next() * w, y = next() * h, length = 4 + next() * 12, angle = (next() - 0.5) * 2.4;
    ctx.strokeStyle = next() > 0.5 ? "rgba(255,238,205,0.09)" : "rgba(70,44,18,0.09)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.stroke();
  }
  mottle(ctx, w, h, 4, 0.06);
  ctx.fillStyle = "rgba(26,20,18,0.9)";
  let size = 92;
  do ctx.font = `${size}px ${HAND}`;
  while (ctx.measureText(`To ${to}`).width > w - 290 && (size -= 4) > 40);
  ctx.fillText(`To ${to}`, 200, 220);
  ctx.font = `${Math.min(68, size * 0.78)}px ${HAND}`;
  ctx.fillText(`from ${from}`, 260, 370, w - 330);
  return toTexture(canvas, anisotropy);
}
