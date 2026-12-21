import gsap from 'gsap';

/**
 * Sticker peel physics, ported unchanged from the PreLoader logo sticker experiment
 * (itself a port of Sour Tape by Hank-D-Tank). The logo is cut into vertical strips,
 * and every frame lays them out along a bent, folded, waving curve from one `pose`.
 */
export const STRIP_COUNT = 64;

export type StickerPose = {
  alpha: number;
  scale: number;
  tilt: number;
  rise: number;
  bend: number;
  fold: number;
  wave: number;
  phase: number;
  shine: number;
};

export const initialPose = (): StickerPose => ({ alpha: 0, scale: 0.62, tilt: -78, rise: 0.064, bend: 1.85, fold: 1, wave: 0.35, phase: 0, shine: 0 });

export function drawSticker(pose: StickerPose, box: HTMLElement, sticker: HTMLElement, strips: HTMLElement[]) {
  const width = box.offsetWidth;
  const stripWidth = width / STRIP_COUNT;
  const angles: number[] = [];
  const centers: { x: number; z: number }[] = [];
  let x = 0;
  let z = 0;

  for (let index = 0; index < STRIP_COUNT; index++) {
    const along = (index + 0.5) / STRIP_COUNT;
    const crease = gsap.utils.clamp(0, 1, (along - 0.22) / 0.18);
    const angle = pose.bend * (along - 0.5) + pose.fold * crease * crease * (3 - 2 * crease) + pose.wave * Math.sin(2 * Math.PI * (1.95 * along - pose.phase));
    angles.push(angle);
    centers.push({ x: x + (Math.cos(angle) * stripWidth) / 2, z: z + (Math.sin(angle) * stripWidth) / 2 });
    x += Math.cos(angle) * stripWidth;
    z += Math.sin(angle) * stripWidth;
  }

  const shiftX = (width - x) / 2;
  const middleZ = centers[STRIP_COUNT / 2].z;
  const stickerTransform = `translateY(${pose.rise * width}px) rotateX(${pose.tilt}deg) scale3d(${pose.scale}, ${pose.scale}, ${pose.alpha < 1 ? 0.001 : 1})`;
  strips.forEach((strip, index) => {
    const facing = Math.cos(angles[index]);
    const moveX = centers[index].x + shiftX - width / 2;
    strip.style.transform = `${stickerTransform} translate3d(${moveX}px, 0, ${centers[index].z - middleZ}px) rotateY(${-angles[index]}rad) translateX(${width / 2 - (index + 0.5) * stripWidth}px)`;
    strip.style.setProperty('--light', String(Math.max(0.2, facing < 0 ? -facing : 1 - 0.48 * (1 - facing))));
    strip.classList.toggle('flipped', facing < 0);
  });

  [...strips.keys()]
    .sort((a, b) => centers[a].z - centers[b].z)
    .forEach((index, order) => (strips[index].style.zIndex = String(order)));
  sticker.style.opacity = String(pose.alpha);
  sticker.style.setProperty('--shine', String(pose.shine));
}
