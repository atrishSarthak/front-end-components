/** x to the right, z towards the viewer, rot anticlockwise in degrees. Centimetres. */
export type Spot = { x: number; z: number; rot: number };
export type Layout = {
  box: Spot;
  lid: Spot;
  prints: Spot[];
  /** Area the open view must contain. */
  open: { x: number; z: number; width: number; depth: number; elevation: number };
  closed: { width: number; depth: number; elevation: number; azimuth: number };
};

const landscape: Layout = {
  box: { x: -3, z: 2.5, rot: -4 },
  lid: { x: -25.5, z: -8, rot: 7 },
  prints: [
    { x: -19.5, z: 9.5, rot: -6 },
    { x: -34, z: 8.5, rot: 5 },
    { x: -5.5, z: -13, rot: 4 },
    { x: 12.5, z: -12, rot: -5 },
    { x: 17.5, z: 2.2, rot: 3 },
    { x: 30, z: -8.5, rot: -9 },
    { x: 31, z: 9.5, rot: 6 },
  ],
  open: { x: -1.5, z: 0.5, width: 84, depth: 42, elevation: 74 },
  closed: { width: 44, depth: 22, elevation: 40, azimuth: 16 },
};

const portrait: Layout = {
  box: { x: -1, z: 1, rot: -4 },
  lid: { x: -7, z: -15.5, rot: 6 },
  prints: [
    { x: -12, z: 18, rot: -5 },
    { x: -8.5, z: -29, rot: 5 },
    { x: 9.5, z: -27.5, rot: -7 },
    { x: 12.5, z: -13, rot: 5 },
    { x: 6.5, z: 15.5, rot: 4 },
    { x: 8, z: 27, rot: -6 },
    { x: -9, z: 32, rot: 5 },
  ],
  open: { x: 0, z: 4.5, width: 41, depth: 86, elevation: 78 },
  closed: { width: 25, depth: 24, elevation: 46, azimuth: 14 },
};

export const layoutFor = (aspect: number) => (aspect < 0.95 ? portrait : landscape);

/** Corners of a rotated rectangle's overlap test: the shortest way to slide `a` clear of `b`. */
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
