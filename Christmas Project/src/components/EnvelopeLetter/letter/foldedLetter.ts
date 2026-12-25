import * as THREE from "three";
import { LETTER } from "../dimensions";
import {
  backFragmentShader, frontFragmentShader, paperVertexShader,
  shadowFragmentShader, shadowVertexShader,
} from "./shaders";

const { width: WIDTH, panelHeight: PANEL, height: HEIGHT } = LETTER;
const FOLDED_ANGLE = -Math.PI;
const LAYER_GAP = 1;
const BACK_BLEED = 2;
const SHADOW_REACH = 80;

/**
 * One sheet folded in thirds. The middle panel hangs from the top panel and the
 * bottom panel from the middle one. The origin is the centre of the folded packet.
 */
export function createFoldedLetter(image: HTMLCanvasElement, paperColor: string, anisotropy: number) {
  const texture = new THREE.CanvasTexture(image);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = anisotropy;

  const grainOrigin = { value: new THREE.Vector2() };
  const front = new THREE.ShaderMaterial({
    uniforms: { uTexture: { value: texture }, uGrainOrigin: grainOrigin },
    vertexShader: paperVertexShader,
    fragmentShader: frontFragmentShader,
  });
  // Shaders write display colours directly, matching the untouched text snapshot.
  const back = new THREE.ShaderMaterial({
    uniforms: {
      uPaper: { value: new THREE.Color().setStyle(paperColor, THREE.LinearSRGBColorSpace) },
      uGrainOrigin: grainOrigin,
    },
    vertexShader: paperVertexShader,
    fragmentShader: backFragmentShader,
  });

  const geometries: THREE.BufferGeometry[] = [];
  const backGeometry = new THREE.PlaneGeometry(WIDTH + BACK_BLEED * 2, PANEL + BACK_BLEED * 2);
  geometries.push(backGeometry);

  function createPanel(index: number) {
    const geometry = new THREE.PlaneGeometry(WIDTH, PANEL);
    geometries.push(geometry);
    const uvs = geometry.attributes.uv;
    for (let i = 0; i < uvs.count; i++) uvs.setY(i, 1 - (index + 1) / 3 + uvs.getY(i) / 3);
    const backMesh = new THREE.Mesh(backGeometry, back);
    backMesh.rotation.y = Math.PI;
    const panel = new THREE.Group();
    panel.add(new THREE.Mesh(geometry, front), backMesh);
    return panel;
  }

  const group = new THREE.Group();
  const topFold = new THREE.Group();
  topFold.position.y = -PANEL / 2;
  const middlePanel = createPanel(1);
  middlePanel.position.y = -PANEL / 2;
  const bottomFold = new THREE.Group();
  bottomFold.position.y = -PANEL;
  const bottomPanel = createPanel(2);
  bottomPanel.position.y = -PANEL / 2;
  bottomFold.add(bottomPanel);
  topFold.add(middlePanel, bottomFold);
  group.add(createPanel(0), topFold);

  const shadowMaterial = new THREE.ShaderMaterial({
    uniforms: { uCentre: { value: new THREE.Vector2() }, uHalfSize: { value: new THREE.Vector2() } },
    vertexShader: shadowVertexShader,
    fragmentShader: shadowFragmentShader,
    transparent: true,
    depthWrite: false,
  });
  const shadowGeometry = new THREE.PlaneGeometry(WIDTH + SHADOW_REACH * 2, HEIGHT + SHADOW_REACH * 2);
  shadowGeometry.translate(0, -PANEL, 0);
  geometries.push(shadowGeometry);
  const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
  shadow.position.z = -LAYER_GAP * 3;
  group.add(shadow);

  return {
    group,
    grainOrigin: grainOrigin.value,
    /** Each fold runs from 0 (folded) to 1 (flat). */
    setFolds(first: number, second: number) {
      const firstFolded = 1 - first;
      const secondFolded = 1 - second;
      topFold.rotation.x = FOLDED_ANGLE * firstFolded;
      bottomFold.rotation.x = FOLDED_ANGLE * secondFolded;
      // Folded layers rest on one another instead of sharing a plane.
      middlePanel.position.z = -LAYER_GAP * 2 * firstFolded;
      bottomFold.position.z = -LAYER_GAP * 2 * firstFolded;
      bottomPanel.position.z = -LAYER_GAP * secondFolded;

      // The shadow reaches as far as the lowest edge of the sheet.
      const middleDrop = Math.cos(topFold.rotation.x);
      const bottomDrop = middleDrop + Math.cos(topFold.rotation.x + bottomFold.rotation.x);
      const extra = PANEL * Math.max(0, middleDrop, bottomDrop);
      shadowMaterial.uniforms.uCentre.value.set(0, -extra / 2);
      shadowMaterial.uniforms.uHalfSize.value.set(WIDTH / 2, (PANEL + extra) / 2);
    },
    dispose() {
      geometries.forEach((geometry) => geometry.dispose());
      front.dispose();
      back.dispose();
      shadowMaterial.dispose();
      texture.dispose();
    },
  };
}
