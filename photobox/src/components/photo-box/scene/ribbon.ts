import * as THREE from "three";

const UP = new THREE.Vector3(0, 1, 0);
const THICKNESS = 0.03;

/**
 * A band of ribbon following `points`, `across` giving its width direction at each. It has two
 * faces a ribbon's thickness apart, so each side faces out and shades correctly. Three vertices
 * across, so a cut end can be notched the way ribbon is trimmed.
 */
export function ribbon(points: THREE.Vector3[], across: THREE.Vector3[], width: number | number[], notch = false) {
  const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
  let travelled = 0;
  const last = points.length - 1;
  const rows = points.length * 3;
  for (const face of [1, -1]) {
    travelled = 0;
    points.forEach((point, i) => {
      if (i) travelled += point.distanceTo(points[i - 1]);
      const w = typeof width === "number" ? width : width[i];
      const tangent = points[Math.min(i + 1, last)].clone().sub(points[Math.max(i - 1, 0)]).normalize();
      const out = new THREE.Vector3().crossVectors(tangent, across[i]).normalize().multiplyScalar(face * THICKNESS / 2);
      for (const k of [-0.5, 0, 0.5]) {
        const q = point.clone().addScaledVector(across[i], k * w).add(out);
        if (notch && i === last && k === 0) q.addScaledVector(tangent, -w * 0.42);
        positions.push(q.x, q.y, q.z);
        uvs.push(((k + 0.5) * w) / 12, travelled / 12);
      }
    });
    const base = face > 0 ? 0 : rows;
    for (let i = 0; i < last; i++) {
      for (let j = 0; j < 2; j++) {
        const a = base + i * 3 + j, b = a + 1, c = a + 3, d = c + 1;
        if (face > 0) indices.push(a, c, b, b, c, d);
        else indices.push(a, b, c, b, d, c);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Over a lid edge, across the top and down the other side, in the (s, y) plane. */
export function overTheLid(half: number, height: number, lift: number, radius = 0.2) {
  const path: [number, number][] = [[-(half + lift), 0.12], [-(half + lift), height - radius]];
  const corner = (cx: number, from: number, to: number) => {
    for (let i = 1; i <= 6; i++) {
      const a = from + ((to - from) * i) / 6;
      path.push([cx + (radius + lift) * Math.cos(a), height - radius + (radius + lift) * Math.sin(a)]);
    }
  };
  corner(-(half - radius), Math.PI, Math.PI / 2);
  corner(half - radius, Math.PI / 2, 0);
  path.push([half + lift, 0.12]);
  return path;
}

/** One loop of a bow, leaving the knot along `direction` and coming back to it. */
export function bowLoop(knot: THREE.Vector3, direction: THREE.Vector3, length: number, rise: number, lean: number) {
  const points: THREE.Vector3[] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const out = 0.25 + (length * (1 - Math.cos(t))) / 2;
    const s = Math.sin(t);
    const up = 0.15 + (s > 0 ? rise * s : rise * 0.3 * s);
    points.push(knot.clone().addScaledVector(direction, out).addScaledVector(UP, up));
  }
  const flat = new THREE.Vector3().crossVectors(direction, UP).normalize();
  const across = points.map((_, i) => {
    const tangent = points[Math.min(i + 1, steps)].clone().sub(points[Math.max(i - 1, 0)]).normalize();
    const twist = lean * Math.sin((i / steps) * Math.PI);
    const side = new THREE.Vector3().crossVectors(tangent, flat).normalize();
    return flat.clone().multiplyScalar(Math.cos(twist)).addScaledVector(side, Math.sin(twist)).normalize();
  });
  const widths = points.map((_, i) => 2 * (0.82 + 0.28 * Math.sin((i / steps) * Math.PI)));
  return ribbon(points, across, widths);
}

/** A tail lying loose on the lid. */
export function bowTail(knot: THREE.Vector3, direction: THREE.Vector3, surface: number, length: number, seed: number) {
  const side = new THREE.Vector3().crossVectors(direction, UP).normalize();
  const points: THREE.Vector3[] = [], across: THREE.Vector3[] = [];
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * length;
    const p = knot.clone().addScaledVector(direction, s).addScaledVector(side, Math.sin(s * 0.7 + seed) * 0.35);
    p.y = surface + (knot.y - surface) * Math.exp(-s * 1.6) + 0.03 * (1 + Math.sin(s * 2.1 + seed));
    points.push(p);
    const twist = 0.05 * Math.sin(s * 0.9 + seed);
    across.push(side.clone().multiplyScalar(Math.cos(twist)).addScaledVector(UP, Math.sin(twist)));
  }
  return ribbon(points, across, 2, true);
}
