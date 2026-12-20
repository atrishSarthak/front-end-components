import * as THREE from "three";
import { TAG } from "./artwork";
import type { Materials } from "./materials";
import { bowLoop, bowTail, overTheLid, ribbon } from "./ribbon";
import { bevel, cap, sweep } from "./sweep";

/** Outer sizes in centimetres. */
export const BOX = { width: 17.4, depth: 12.4, height: 6, wall: 0.34 } as const;
export const LID = { width: 18.2, depth: 13.2, height: 2.7, wall: 0.3 } as const;
export const LID_SEAT = BOX.height + 0.3 - LID.height;
/** The card insert the contents rest on. */
export const STACK_TOP = 3.3;

const RADIUS = 0.22;
const EDGE = 0.1;
const CLOTH_UV = 1 / 30; // the scan covers 30 cm
const RIBBON = 2;

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[]) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function createBase(materials: Materials) {
  const { width, depth, height, wall } = BOX;
  const group = new THREE.Group();
  const turnIn = height - 1.1;
  group.add(
    mesh(sweep(width, depth, RADIUS, [
      { inset: EDGE, y: 0 },
      ...bevel({ inset: EDGE * 0.6, y: 0.01 }, { inset: 0, y: EDGE }, { inset: 0, y: 0 }),
      ...bevel({ inset: 0, y: height - EDGE }, { inset: EDGE, y: height }, { inset: 0, y: height }),
      ...bevel({ inset: wall - EDGE, y: height }, { inset: wall, y: height - EDGE }, { inset: wall, y: height }),
      { inset: wall, y: turnIn },
      { inset: wall - 0.03, y: turnIn - 0.03 },
    ], CLOTH_UV), materials.cloth),
    mesh(sweep(width, depth, RADIUS, [{ inset: wall - 0.02, y: turnIn }, { inset: wall - 0.02, y: STACK_TOP }], 0.1), materials.liner),
    mesh(cap(width, depth, RADIUS, { inset: wall - 0.02, y: STACK_TOP }, 0.1), materials.liner),
  );
  return group;
}

/** The lid, tied with a ribbon and bow, a tag on a string. */
export function createLid(materials: Materials, tag: THREE.Texture) {
  const { width, depth, height, wall } = LID;
  const group = new THREE.Group();
  const ceiling = height - 0.3;
  group.add(
    mesh(cap(width, depth, RADIUS, { inset: wall, y: ceiling }, 0.1, true), materials.liner),
    mesh(sweep(width, depth, RADIUS, [
      { inset: wall, y: ceiling },
      ...bevel({ inset: wall, y: EDGE }, { inset: wall - EDGE, y: 0 }, { inset: wall, y: 0 }),
      ...bevel({ inset: EDGE, y: 0 }, { inset: 0, y: EDGE }, { inset: 0, y: 0 }),
      ...bevel({ inset: 0, y: height - EDGE }, { inset: EDGE, y: height }, { inset: 0, y: height }),
      { inset: EDGE + 0.12, y: height },
    ], CLOTH_UV), materials.cloth),
    mesh(cap(width, depth, RADIUS, { inset: EDGE + 0.12, y: height }, CLOTH_UV), materials.cloth),
  );

  // Two bands crossing on top, the second lying over the first.
  const band = (half: number, lift: number, alongX: boolean) => {
    const path = overTheLid(half, height, lift);
    const points = path.map(([s, y]) => (alongX ? new THREE.Vector3(s, y, 0) : new THREE.Vector3(0, y, s)));
    const across = points.map(() => (alongX ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0)));
    return mesh(ribbon(points, across, RIBBON), materials.ribbon);
  };
  group.add(band(width / 2, 0.035, true), band(depth / 2, 0.065, false));

  // The bow
  const top = height + 0.1;
  const knot = new THREE.Vector3(0, top + 0.45, 0);
  const knotPoints = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return new THREE.Vector3(0, knot.y + 0.42 * Math.cos(a), 0.55 * Math.sin(a));
  });
  group.add(
    mesh(ribbon(knotPoints, knotPoints.map(() => new THREE.Vector3(1, 0, 0)), 1.5), materials.ribbon),
    mesh(bowLoop(knot, new THREE.Vector3(1, 0, 0.2).normalize(), 3.6, 1.7, 0.55), materials.ribbon),
    mesh(bowLoop(knot, new THREE.Vector3(-1, 0, 0.12).normalize(), 3.4, 1.6, -0.5), materials.ribbon),
    mesh(bowTail(knot.clone().setY(top + 0.25), new THREE.Vector3(-0.55, 0, 0.83).normalize(), top, 6, 0.4), materials.ribbon),
    mesh(bowTail(knot.clone().setY(top + 0.25), new THREE.Vector3(0.6, 0, -0.8).normalize(), top, 5.4, 2.1), materials.ribbon),
  );

  // The tag
  const { width: tw, height: th, hole } = TAG;
  const outline = new THREE.Shape()
    .moveTo(-tw / 2 + 0.6, th / 2).lineTo(tw / 2, th / 2).lineTo(tw / 2, -th / 2)
    .lineTo(-tw / 2 + 0.6, -th / 2).lineTo(-tw / 2, -th / 2 + 0.6).lineTo(-tw / 2, th / 2 - 0.6).closePath();
  outline.holes.push(new THREE.Path().absarc(-tw / 2 + hole, 0, 0.17, 0, Math.PI * 2, true));
  const card = new THREE.ExtrudeGeometry(outline, { depth: 0.03, bevelEnabled: false, curveSegments: 16 });
  card.rotateX(-Math.PI / 2);
  tag.repeat.set(1 / tw, 1 / th);
  tag.offset.set(0.5, 0.5);
  const face = new THREE.MeshStandardMaterial({ map: tag, roughness: 0.9, envMapIntensity: 0.25 });
  const label = mesh(card, [face, materials.kraftEdge]);
  label.position.set(4.4, top - 0.02, 3.7);
  label.rotation.y = -0.2;
  label.updateMatrix();
  group.add(label);
  const eye = new THREE.Vector3(-tw / 2 + hole, 0.02, 0).applyMatrix4(label.matrix);
  const from = new THREE.Vector3(0.3, knot.y - 0.25, 0.45);
  const string = new THREE.CatmullRomCurve3([
    from,
    from.clone().lerp(eye, 0.35).setY(top + 0.18),
    from.clone().lerp(eye, 0.75).setY(top + 0.05),
    eye,
    eye.clone().add(new THREE.Vector3(0.25, -0.03, 0.05)),
  ]);
  group.add(mesh(new THREE.TubeGeometry(string, 48, 0.035, 6), materials.twine));
  group.userData.dispose = () => face.dispose();
  return group;
}
