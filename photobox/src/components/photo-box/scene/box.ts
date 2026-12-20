import * as THREE from "three";
import type { Materials } from "./materials";
import { shadeByWindow } from "./lighting";
import { bevel, cap, sweep } from "./sweep";

/** Outer sizes in centimetres, made to hold 10 x 15 prints. */
export const BOX = { width: 17.4, depth: 12.4, height: 6, wall: 0.34 } as const;
export const LID = { width: 18.2, depth: 13.2, height: 2.7, wall: 0.3 } as const;
export const LID_SEAT = BOX.height + 0.3 - LID.height;
/** Top of the paper stack that fills the bottom of the box. */
export const STACK_TOP = 3.3;

const RADIUS = 0.22;
const EDGE = 0.1;
const CLOTH_UV = 1 / 30; // the scan covers 30 cm

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material) {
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
    mesh(sweep(width, depth, RADIUS, [{ inset: wall - 0.02, y: turnIn }, { inset: wall - 0.02, y: 0.3 }], 0.1), materials.liner),
    mesh(cap(width, depth, RADIUS, { inset: wall - 0.02, y: 0.3 }, 0.1), materials.liner),
  );
  return group;
}

export function createLid(materials: Materials, label: THREE.Texture) {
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
  const paper = new THREE.MeshStandardMaterial({ map: label, roughness: 0.85, envMapIntensity: 0.25 });
  paper.onBeforeCompile = shadeByWindow;
  const card = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.03, 3.8), [
    materials.paperEdge, materials.paperEdge, paper, materials.paperEdge, materials.paperEdge, materials.paperEdge,
  ]);
  card.position.y = height + 0.012;
  card.rotation.y = 0.008; // pasted on by hand
  card.castShadow = card.receiveShadow = true;
  group.add(card);
  return group;
}

/** The prints that stay in the box: only their edges and a top sheet are ever seen. */
export function createStack(materials: Materials) {
  const group = new THREE.Group();
  const sheets = 26;
  const bottom = 0.3;
  const thickness = (STACK_TOP - bottom) / sheets;
  const geometry = new THREE.BoxGeometry(15, thickness * 0.72, 10);
  const instanced = new THREE.InstancedMesh(geometry, materials.paperEdge, sheets);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < sheets; i++) {
    const wobble = (n: number) => Math.sin(i * 12.9898 + n * 78.233) * 0.5;
    matrix.makeRotationY(wobble(3) * 0.03);
    matrix.setPosition(wobble(1) * 0.45, bottom + (i + 0.5) * thickness, wobble(2) * 0.4);
    instanced.setMatrixAt(i, matrix);
  }
  instanced.castShadow = instanced.receiveShadow = true;
  group.add(instanced);
  return group;
}
