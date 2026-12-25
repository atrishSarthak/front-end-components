import gsap from 'gsap';

export type ItemId = 'book' | 'bouquet' | 'letter';

/** Box size in px at full size (gift.css --w / --h / --rim): its height is half its width. */
const W = 420;
const H = W / 2;
const RIM = W * 0.14;

/** The box's perspective (gift.css): deep under the tree (the room's camera), closer once open. */
const P_ROOM = 2600;
const P_OPEN = 1300;
/** Height above the floor of the things once out (all at one height, so their sizes match). */
const Z_OUT = H + 60;
const Z_FORWARD = H + 380;

const ITEMS: ItemId[] = ['book', 'bouquet', 'letter'];

/**
 * Where everything goes once open, from the screen's size: the box centre-right, the
 * things in a column down the left (each with its note to its right), the bouquet, when
 * brought forward, in the middle. Returned in the box's own units (its plane, before the
 * perspective and the anchor's scale), so a screen point is reached exactly.
 */
function layout(scope: HTMLElement) {
  const w = scope.clientWidth;
  const h = scope.clientHeight;
  if (w <= 760 && h > w) return phoneLayout(w, h);
  const scale = Math.min(1, h / 900, w / 1440) * 0.7;
  const cx = w * 0.59;
  const cy = h * 0.54;
  const at = (sx: number, sy: number, z: number) => {
    const k = (scale * P_OPEN) / (P_OPEN - z);
    return { x: (sx - cx) / k, y: (sy - cy) / k, z };
  };
  const column = w * 0.19;
  const settled: Record<ItemId, gsap.TweenVars> = {
    book: { ...at(column, h * 0.19, Z_OUT), rotation: -4 },
    bouquet: { ...at(column, h * 0.5, Z_OUT), rotation: 2 },
    // Turned as the letter screen's envelope first lies (EnvelopeLetter: -5deg).
    letter: { ...at(column, h * 0.81, Z_OUT), rotation: -5 },
  };
  return { cx, cy, scale, settled, // Brought forward: left of the box (never over it), and larger.
    forward: { ...at(w * 0.33, h * 0.5, Z_FORWARD), rotation: 0, scale: 1.4 } };
}

/**
 * Phones held upright (gift.css has the same breakpoint): the box in the top left with its
 * lid laid to its right, the three things in a column below, each with its note to its right.
 */
function phoneLayout(w: number, h: number) {
  const scale = Math.min(w / 390, h / 844) * 0.4;
  const cx = w * 0.27;
  const cy = h * 0.24;
  const at = (sx: number, sy: number, z: number) => {
    const k = (scale * P_OPEN) / (P_OPEN - z);
    return { x: (sx - cx) / k, y: (sy - cy) / k, z };
  };
  const column = w * 0.28;
  const settled: Record<ItemId, gsap.TweenVars> = {
    book: { ...at(column, h * 0.47, Z_OUT), rotation: -4 },
    bouquet: { ...at(column, h * 0.655, Z_OUT), rotation: 2 },
    letter: { ...at(column, h * 0.845, Z_OUT), rotation: -5 },
  };
  return { cx, cy, scale, settled, forward: { ...at(w * 0.5, h * 0.52, Z_FORWARD), rotation: 0, scale: 1.4 } };
}

type Hooks = { onOpened: () => void; onClosed: () => void };

/**
 * The gift's opening, as one paused timeline (reversed to put it all back):
 * a little lift, then the box glides to the middle of the screen as the view turns to
 * look straight down on it, and the room blurs; the lid lifts, is carried clear and laid
 * beside the box; the three things inside rise out one at a time and line up on the left.
 */
export function buildOpening(scope: HTMLElement, { onOpened, onClosed }: Hooks) {
  const q = gsap.utils.selector(scope);
  const anchor = q('.giftbox-anchor')[0] as HTMLElement;
  const item = (id: ItemId) => q(`.gift-item[data-item='${id}']`)[0] as HTMLElement;

  // Where the box goes: centre-right (the things inside line up on the left).
  const target = () => {
    const L = layout(scope);
    return {
      x: L.cx - (anchor.offsetLeft + anchor.offsetWidth / 2),
      y: L.cy - (anchor.offsetTop + anchor.offsetHeight / 2),
      scale: L.scale,
    };
  };

  // Waiting in the tissue, one above the other (never at the same depth, so they never flicker).
  ITEMS.forEach((id, i) => gsap.set(item(id), { xPercent: -50, yPercent: -50, x: 0, y: 0, z: H - 50 - i * 14, scale: 0.55, autoAlpha: 0 }));
  gsap.set(q('.gift__close'), { autoAlpha: 0 });

  const tl = gsap.timeline({ paused: true, onComplete: onOpened, onReverseComplete: onClosed });

  tl.to(q('.gift__intro'), { autoAlpha: 0, duration: 0.35, ease: 'power1.out' }, 0)
    .fromTo(q('.gift__veil'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9, ease: 'power2.out' }, 0.1)
    // The lift: up off the floor, and back down as it lands in the middle.
    .to(q('.giftbox'), { z: 46, duration: 0.45, ease: 'power2.out' }, 0)
    .to(q('.giftbox'), { z: 0, duration: 0.55, ease: 'power2.inOut' }, 1.15)
    .to(anchor, { x: () => target().x, y: () => target().y, scale: () => target().scale, duration: 1.45, ease: 'power3.inOut' }, 0.15)
    // The room's camera (low, far, warm light) to the one above the box (close, clear light).
    .fromTo(anchor, { perspective: P_ROOM }, { perspective: P_OPEN, duration: 1.45, ease: 'power3.inOut' }, 0.15)
    .fromTo(q('.giftbox-tilt'), { rotationX: 71 }, { rotationX: 0, duration: 1.45, ease: 'power3.inOut' }, 0.15)
    .fromTo(q('.giftbox'), { rotation: -24 }, { rotation: 0, duration: 1.45, ease: 'power3.inOut' }, 0.15)
    .fromTo(q('.giftbox__bow img'), { rotationX: -34 }, { rotationX: 0, duration: 1.1, ease: 'power2.inOut' }, 0.3)
    // The room's warm, dim light on the box fades to clear light (gift.css --warm).
    .fromTo(anchor, { '--warm': 1 }, { '--warm': 0, duration: 1.2, ease: 'power2.inOut' }, 0.25)
    .to(q('.gift__floor-shadow'), { autoAlpha: 0, duration: 0.3 }, 0);

  // The lid: lifted straight up and tipped a touch, carried clear of the box while still up
  // (so it never passes through the box's walls), then laid flat on the floor beside it.
  const lid = q('.giftbox__lid');
  tl.to(lid, { z: 110, rotationX: 6, duration: 0.5, ease: 'power2.out' }, 1.65)
    .to(lid, { x: W * 1.06, y: W * 0.06, rotation: 7, duration: 0.6, ease: 'power2.inOut' }, 2.1)
    .to(lid, { z: RIM - H, rotationX: 0, duration: 0.45, ease: 'power2.in' }, 2.55)
    // Landing: a tiny settle.
    .to(lid, { z: RIM - H + 4, duration: 0.1, ease: 'power1.out' }, 3.0)
    .to(lid, { z: RIM - H, duration: 0.16, ease: 'power1.in' }, 3.1);

  // The things inside, one at a time: each rises clear of the rim and is on its way to its
  // place before the next one comes up from beneath it, so they never cross or overlap.
  ITEMS.forEach((id, i) => {
    const at = 2.75 + i * 0.7;
    const el = item(id);
    const to = (key: 'x' | 'y' | 'z' | 'rotation') => () => layout(scope).settled[id][key] as number;
    tl.to(el, { autoAlpha: 1, duration: 0.2, ease: 'none' }, at)
      .to(el, { z: H + 210, y: -24, scale: 1, duration: 0.5, ease: 'power2.out' }, at)
      .to(el, { x: to('x'), y: to('y'), z: to('z'), rotation: to('rotation'), duration: 0.85, ease: 'power3.inOut' }, at + 0.4);
  });

  tl.to(q('.gift__close'), { autoAlpha: 1, duration: 0.4 }, '>-0.2');
  return tl;
}

/** Brings the bouquet forward (the others step back), or puts everything back in its column. */
export function focusItem(scope: HTMLElement, focused: ItemId | null, reduced: boolean) {
  const q = gsap.utils.selector(scope);
  const duration = reduced ? 0 : 0.85;
  const L = layout(scope);
  for (const id of ITEMS) {
    const el = q(`.gift-item[data-item='${id}']`)[0];
    if (!el || gsap.getProperty(el, 'visibility') === 'hidden') continue;
    if (focused === id) gsap.to(el, { ...L.forward, duration, ease: 'power3.inOut', overwrite: 'auto' });
    else gsap.to(el, { ...L.settled[id], scale: 1, filter: focused ? 'brightness(0.42) blur(5px)' : 'brightness(1) blur(0px)', duration, ease: 'power3.inOut', overwrite: 'auto' });
  }
}
