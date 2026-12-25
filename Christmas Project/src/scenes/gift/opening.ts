import gsap from 'gsap';

export type ItemId = 'book' | 'bouquet' | 'letter';

/** Box size in px at full size (gift.css --w / --h / --rim): its height is half its width. */
const W = 420;
const H = W / 2;
const RIM = W * 0.14;

/**
 * Where each thing settles once it is out of the box (px from the box's centre, in its
 * own plane; z is height above the floor). In a row over the box, the bouquet highest.
 */
const SETTLED: Record<ItemId, gsap.TweenVars> = {
  book: { x: -370, y: -40, z: H + 70, rotation: -6 },
  bouquet: { x: 0, y: -70, z: H + 110, rotation: 3 },
  letter: { x: 370, y: -20, z: H + 70, rotation: 5 },
};

/** The bouquet, brought forward on its own. */
const FORWARD: gsap.TweenVars = { x: 0, y: -10, z: H + 380, rotation: 0 };

const ITEMS: ItemId[] = ['book', 'bouquet', 'letter'];

type Hooks = { onOpened: () => void; onClosed: () => void };

/**
 * The gift's opening, as one paused timeline (reversed to put it all back):
 * a little lift, then the box glides to the middle of the screen as the view turns to
 * look straight down on it, and the room blurs; the lid lifts, then is set down beside
 * the box; the three things inside rise out one after another and settle in a row.
 */
export function buildOpening(scope: HTMLElement, { onOpened, onClosed }: Hooks) {
  const q = gsap.utils.selector(scope);
  const anchor = q('.giftbox-anchor')[0] as HTMLElement;
  const item = (id: ItemId) => q(`.gift-item[data-item='${id}']`)[0] as HTMLElement;

  // Where the box goes: the middle of the screen, a little low (the things rise above it).
  const target = () => {
    const box = anchor.offsetParent as HTMLElement;
    const centreX = anchor.offsetLeft + anchor.offsetWidth / 2;
    const centreY = anchor.offsetTop + anchor.offsetHeight / 2;
    return {
      x: box.clientWidth / 2 - centreX,
      y: box.clientHeight * 0.6 - centreY,
      scale: Math.min(1, box.clientHeight / 900, box.clientWidth / 1440) * 0.8,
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
    .fromTo(q('.giftbox-tilt'), { rotationX: 60 }, { rotationX: 0, duration: 1.45, ease: 'power3.inOut' }, 0.15)
    .fromTo(q('.giftbox'), { rotation: -30 }, { rotation: 0, duration: 1.45, ease: 'power3.inOut' }, 0.15);

  // The lid: lifted straight up, tipped a touch, then set down on the floor beside the box.
  const lid = q('.giftbox__lid');
  tl.to(lid, { z: 95, rotationX: 7, duration: 0.5, ease: 'power2.out' }, 1.65)
    .to(lid, { x: -W * 1.2, y: W * 0.2, z: RIM - H - 2, rotationX: 0, rotation: -11, duration: 0.95, ease: 'power3.inOut' }, 2.1);

  // The things inside, one after another: up out of the tissue, then over to their place.
  ITEMS.forEach((id, i) => {
    const at = 2.55 + i * 0.2;
    const el = item(id);
    tl.to(el, { autoAlpha: 1, duration: 0.25, ease: 'none' }, at)
      .to(el, { z: H + 230, y: -30, scale: 1, duration: 0.55, ease: 'power2.out' }, at)
      .to(el, { ...SETTLED[id], duration: 0.85, ease: 'power3.inOut' }, at + 0.5);
  });

  tl.to(q('.gift__close'), { autoAlpha: 1, duration: 0.4 }, '>-0.2');
  return tl;
}

/** Brings the bouquet forward (the others step back), or puts everything back in its row. */
export function focusItem(scope: HTMLElement, focused: ItemId | null, reduced: boolean) {
  const q = gsap.utils.selector(scope);
  const duration = reduced ? 0 : 0.85;
  for (const id of ITEMS) {
    const el = q(`.gift-item[data-item='${id}']`)[0];
    if (!el || gsap.getProperty(el, 'visibility') === 'hidden') continue;
    if (focused === id) gsap.to(el, { ...FORWARD, duration, ease: 'power3.inOut', overwrite: 'auto' });
    else gsap.to(el, { ...SETTLED[id], filter: focused ? 'brightness(0.38)' : 'brightness(1)', duration, ease: 'power3.inOut', overwrite: 'auto' });
  }
}
