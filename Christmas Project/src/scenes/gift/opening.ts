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
  return { cx, cy, scale, settled, forward: { ...at(w * 0.5, h * 0.5, Z_FORWARD), rotation: 0 } };
}

type Hooks = { onOpened: () => void; onClosed: () => void };

/**
 * The gift's opening, as one paused timeline (reversed to put it all back):
 * a little lift, then the box glides to the middle of the screen as the view turns to
 * look straight down on it, and the room blurs; the lid lifts, then is set down beside
 * the box; the three things inside rise out one after another and line up on the left.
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

  gsap.set(ITEMS.map(item), { xPercent: -50, yPercent: -50, x: 0, y: 0, z: H - 60, scale: 0.55, autoAlpha: 0 });
  gsap.set(q('.gift__close'), { autoAlpha: 0 });

  const tl = gsap.timeline({ paused: true, onComplete: onOpened, onReverseComplete: onClosed });

  tl.to(q('.gift__intro, .gift__hint'), { autoAlpha: 0, duration: 0.35, ease: 'power1.out' }, 0)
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

  // The lid: lifted straight up, tipped a touch, then set down beside the box, tucked under its corner.
  const lid = q('.giftbox__lid');
  tl.to(lid, { z: 95, rotationX: 7, duration: 0.5, ease: 'power2.out' }, 1.65)
    .to(lid, { x: W * 0.86, y: W * 0.14, z: RIM - H - 2, rotationX: 0, rotation: 9, duration: 0.95, ease: 'power3.inOut' }, 2.1);

  // The things inside, one after another: up out of the tissue, then over to their place.
  ITEMS.forEach((id, i) => {
    const at = 2.55 + i * 0.2;
    const el = item(id);
    const to = (key: 'x' | 'y' | 'z' | 'rotation') => () => layout(scope).settled[id][key] as number;
    tl.to(el, { autoAlpha: 1, duration: 0.25, ease: 'none' }, at)
      .to(el, { z: H + 230, y: -30, scale: 1, duration: 0.55, ease: 'power2.out' }, at)
      .to(el, { x: to('x'), y: to('y'), z: to('z'), rotation: to('rotation'), duration: 0.9, ease: 'power3.inOut' }, at + 0.5);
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
    else gsap.to(el, { ...L.settled[id], filter: focused ? 'brightness(0.38)' : 'brightness(1)', duration, ease: 'power3.inOut', overwrite: 'auto' });
  }
}
