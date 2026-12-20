import { BufferGeometry, Float32BufferAttribute } from "three";

/** `inset` is the distance in from the outer wall, `y` the height. Centimetres throughout. */
export type ProfilePoint = { inset: number; y: number };

const CORNER_STEPS = 8;

function contour(width: number, depth: number, radius: number, inset: number) {
  const x = width / 2 - inset;
  const z = depth / 2 - inset;
  const r = Math.max(radius - inset, 0.015);
  const corners = [[x - r, z - r, 0], [-x + r, z - r, 1], [-x + r, -z + r, 2], [x - r, -z + r, 3]];
  const points: [number, number][] = [[x, 0]];
  for (const [cx, cz, quarter] of corners) {
    for (let i = 0; i <= CORNER_STEPS; i++) {
      const a = (quarter + i / CORNER_STEPS) * (Math.PI / 2);
      points.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
    }
  }
  points.push([x, 0]);
  return points;
}

/** Wraps a cross-section around a rounded rectangle, the way cloth is wrapped over board. */
export function sweep(width: number, depth: number, radius: number, profile: ProfilePoint[], uvScale: number) {
  const outline = contour(width, depth, radius, 0);
  const along = [0];
  for (let i = 1; i < outline.length; i++) {
    along.push(along[i - 1] + Math.hypot(outline[i][0] - outline[i - 1][0], outline[i][1] - outline[i - 1][1]));
  }
  const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
  let travelled = 0;
  profile.forEach((point, j) => {
    if (j) travelled += Math.hypot(point.inset - profile[j - 1].inset, point.y - profile[j - 1].y);
    contour(width, depth, radius, point.inset).forEach(([x, z], i) => {
      positions.push(x, point.y, z);
      uvs.push(along[i] * uvScale, travelled * uvScale);
    });
  });
  const n = outline.length;
  for (let j = 0; j < profile.length - 1; j++) {
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  return build(positions, uvs, indices);
}

/** A flat rounded rectangle facing up, or down for the underside of the lid. */
export function cap(width: number, depth: number, radius: number, point: ProfilePoint, uvScale: number, down = false) {
  const edge = contour(width, depth, radius, point.inset);
  const positions = [0, point.y, 0], uvs = [0, 0], indices: number[] = [];
  for (const [x, z] of edge) {
    positions.push(x, point.y, z);
    uvs.push(x * uvScale, -z * uvScale);
  }
  for (let i = 1; i < edge.length; i++) {
    if (down) indices.push(0, i, i + 1);
    else indices.push(0, i + 1, i);
  }
  return build(positions, uvs, indices);
}

function build(positions: number[], uvs: number[], indices: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Quarter-round between two directions, for edges of wrapped board. */
export function bevel(from: ProfilePoint, to: ProfilePoint, corner: ProfilePoint, steps = 5): ProfilePoint[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, u = 1 - t;
    return {
      inset: u * u * from.inset + 2 * u * t * corner.inset + t * t * to.inset,
      y: u * u * from.y + 2 * u * t * corner.y + t * t * to.y,
    };
  });
}
