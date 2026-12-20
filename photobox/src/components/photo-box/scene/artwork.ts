import * as THREE from "three";
import type { Photo } from "../types";

const HAND = '"Nothing You Could Do"';
const TYPED = '"Courier Prime"';
const PX_PER_CM = 100;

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

/** Soft mottling, so blank paper is never one flat value. */
function mottle(ctx: CanvasRenderingContext2D, width: number, height: number, seed: number) {
  let s = seed * 7919 + 17;
  const random = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const r = (0.15 + random() * 0.35) * width;
    const x = random() * width, y = random() * height;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = random() > 0.5 ? "255,252,242" : "120,96,60";
    g.addColorStop(0, `rgba(${tone},0.035)`);
    g.addColorStop(1, `rgba(${tone},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }
}

export const loadFonts = () =>
  Promise.all([document.fonts.load(`40px ${HAND}`), document.fonts.load(`40px ${TYPED}`), document.fonts.load(`bold 40px ${TYPED}`)]);

/** A lab print: white border, blacks that are not quite black, a little warmth. */
export async function drawPrint(photo: Photo, width: number, height: number, anisotropy: number, seed: number) {
  const image = new Image();
  image.src = photo.src;
  await image.decode();
  const w = width * PX_PER_CM, h = height * PX_PER_CM, border = 0.5 * PX_PER_CM;
  const { canvas, ctx } = surface(w, h);
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, w, h);
  mottle(ctx, w, h, seed);
  const iw = w - border * 2, ih = h - border * 2;
  const scale = Math.max(iw / image.width, ih / image.height);
  const sw = iw / scale, sh = ih / scale;
  ctx.filter = "saturate(0.84) contrast(0.94)";
  ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, border, border, iw, ih);
  ctx.filter = "none";
  ctx.globalCompositeOperation = "lighten";
  ctx.fillStyle = "#1e1c1b";
  ctx.fillRect(border, border, iw, ih);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = "#fffaf1";
  ctx.fillRect(border, border, iw, ih);
  ctx.globalCompositeOperation = "source-over";
  return toTexture(canvas, anisotropy);
}

export function drawBack(photo: Photo, index: number, width: number, height: number, anisotropy: number) {
  const w = width * PX_PER_CM, h = height * PX_PER_CM;
  const { canvas, ctx } = surface(w, h);
  ctx.fillStyle = "#ece6d8";
  ctx.fillRect(0, 0, w, h);
  mottle(ctx, w, h, index + 40);
  // Pencil, written on a slight rise.
  ctx.save();
  ctx.translate(w * 0.1, h * 0.36);
  ctx.rotate(-0.035);
  ctx.fillStyle = "rgba(52,50,56,0.86)";
  let size = 78;
  do ctx.font = `${size}px ${HAND}`;
  while (ctx.measureText(photo.title).width > w * 0.8 && (size -= 4) > 30);
  ctx.fillText(photo.title, 0, 0);
  if (photo.note) {
    ctx.font = `${size * 0.72}px ${HAND}`;
    ctx.fillText(photo.note, size * 0.3, size * 1.55, w * 0.78);
  }
  ctx.restore();
  // Lab frame number.
  ctx.fillStyle = "rgba(92,98,120,0.6)";
  ctx.font = `26px ${TYPED}`;
  ctx.textAlign = "right";
  ctx.fillText(`No. ${String(index + 1).padStart(2, "0")}`, w - 70, h - 64);
  return toTexture(canvas, anisotropy);
}

export function drawLabel(title: string, subtitle: string, anisotropy: number) {
  const w = 1520, h = 760;
  const { canvas, ctx } = surface(w, h);
  ctx.fillStyle = "#eae1cc";
  ctx.fillRect(0, 0, w, h);
  mottle(ctx, w, h, 5);
  ctx.strokeStyle = "#8c3b2c";
  ctx.lineWidth = 9;
  ctx.strokeRect(50, 50, w - 100, h - 100);
  ctx.lineWidth = 3;
  ctx.strokeRect(70, 70, w - 140, h - 140);
  ctx.fillStyle = "rgba(34,30,30,0.9)";
  ctx.textAlign = "center";
  let size = 190;
  do ctx.font = `bold ${size}px ${TYPED}`;
  while (ctx.measureText(title).width > w - 280 && (size -= 8) > 60);
  ctx.fillText(title, w / 2, h * 0.53);
  ctx.font = `74px ${TYPED}`;
  ctx.fillText(subtitle, w / 2, h * 0.73, w - 260);
  return toTexture(canvas, anisotropy);
}
