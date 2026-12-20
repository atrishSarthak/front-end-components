/** x to the right, z towards the viewer, rot anticlockwise in degrees. Centimetres. */
export type Spot = { x: number; z: number; rot: number };
export type Layout = {
  box: Spot;
  lid: Spot;
  candle: { x: number; z: number };
  /** The card first, then the strips. Strips without a spot stay in the box. */
  prints: Spot[];
  /** Area the open view must contain. */
  open: { x: number; z: number; width: number; depth: number; elevation: number };
  /** The closed view, centred this far from the box. */
  closed: { dx: number; dz: number; elevation: number; azimuth: number };
};

const landscape: Layout = {
  box: { x: -3, z: 2.5, rot: -4 },
  lid: { x: -26, z: -6, rot: 8 },
  candle: { x: 8, z: -11 },
  prints: [
    { x: -22.5, z: 12, rot: -5 },
    { x: 10.5, z: 3.5, rot: -7 },
    { x: 17.5, z: 2, rot: 4 },
    { x: 24.5, z: 4.5, rot: -4 },
    { x: 31.5, z: 1.5, rot: 6 },
  ],
  open: { x: -1, z: 1, width: 80, depth: 42, elevation: 72 },
  closed: { dx: 0, dz: 0, elevation: 30, azimuth: 16 },
};

const portrait: Layout = {
  box: { x: -1, z: 0, rot: -4 },
  lid: { x: -6, z: -16.5, rot: 6 },
  candle: { x: 10.5, z: -16 },
  prints: [
    { x: 0, z: 15.5, rot: -4 },
    { x: -13.5, z: 33, rot: -5 },
    { x: -4.5, z: 34, rot: 4 },
    { x: 4.5, z: 33, rot: -3 },
    { x: 13.5, z: 34, rot: 6 },
  ],
  open: { x: 0, z: 9, width: 41, depth: 76, elevation: 78 },
  closed: { dx: 0, dz: 0, elevation: 44, azimuth: 12 },
};

export const layoutFor = (aspect: number) => (aspect < 0.95 ? portrait : landscape);

/** Overlap test of two rotated rectangles: the shortest way to slide `a` clear of `b`. */
export function separate(a: Spot & { w: number; d: number }, b: Spot & { w: number; d: number }) {
  const axes = (s: Spot) => {
    const r = (s.rot * Math.PI) / 180;
    return [[Math.cos(r), -Math.sin(r)], [Math.sin(r), Math.cos(r)]];
  };
  const A = axes(a), B = axes(b);
  let best = Infinity, push: [number, number] = [0, 0];
  for (const [ax, az] of [...A, ...B]) {
    const reach = (s: typeof a, S: number[][]) =>
      (s.w / 2) * Math.abs(S[0][0] * ax + S[0][1] * az) + (s.d / 2) * Math.abs(S[1][0] * ax + S[1][1] * az);
    const gap = (a.x - b.x) * ax + (a.z - b.z) * az;
    const depth = reach(a, A) + reach(b, B) - Math.abs(gap);
    if (depth <= 0) return null;
    if (depth < best) {
      best = depth;
      const sign = gap < 0 ? -1 : 1;
      push = [ax * depth * sign, az * depth * sign];
    }
  }
  return push;
}
