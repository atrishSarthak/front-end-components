import * as THREE from "three";

const KEYS = 4;
const SKIES = 4;
const DISTANCE = 190;
const KEY_SPREAD = 0.03; // the window's apparent half-width, in radians
const toWindow = new THREE.Vector3(-0.62, 0.78, -0.5).normalize();

const side = new THREE.Vector3().crossVectors(toWindow, new THREE.Vector3(0, 1, 0)).normalize();
const up = new THREE.Vector3().crossVectors(side, toWindow);

const glsl = (v: THREE.Vector3) => `vec3(${v.toArray().map((n) => n.toFixed(6)).join(", ")})`;

/**
 * The shadow of the window's glazing bars, already out of focus. Worked out per pixel rather
 * than cast by geometry, so it is as smooth in a moving frame as in a still one.
 */
export function shadeByWindow(shader: { fragmentShader: string }) {
  const info = "getDirectionalLightInfo( directionalLight, directLight );";
  const lights = THREE.ShaderChunk.lights_fragment_begin.replace(
    info, `${info}\n\t\tif ( UNROLLED_LOOP_INDEX < ${KEYS} ) directLight.color *= windowLight;`,
  );
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>
      float glazingBar(float distance) {
        return 1.0 - 0.78 * smoothstep(6.0, 0.0, abs(distance));
      }`)
    .replace("#include <lights_fragment_begin>", `
      vec3 onTable = cameraPosition - vViewPosition * mat3(viewMatrix);
      vec2 pane = vec2(dot(onTable, ${glsl(side)}), dot(onTable, ${glsl(up)}));
      float windowLight = glazingBar(pane.x + 27.0) * glazingBar(pane.x - 25.0)
        * glazingBar(pane.y - 25.0) * glazingBar(pane.y + 23.0);
      ${lights}`);
}

const fract = (v: number) => v - Math.floor(v);

/**
 * A window and the light of the room. Several shadowed lights sample each of them, and every
 * still frame moves the samples, so averaging frames gives true soft shadows and occlusion.
 */
export function createLighting(scene: THREE.Scene) {
  const focus = new THREE.Object3D();
  scene.add(focus);

  const make = (color: number, intensity: number, size: number, radius: number) => {
    const light = new THREE.DirectionalLight(color, intensity);
    light.target = focus;
    light.castShadow = true;
    light.shadow.mapSize.set(size, size);
    light.shadow.radius = radius;
    light.shadow.camera.near = 20;
    light.shadow.camera.far = DISTANCE + 90;
    scene.add(light);
    return light;
  };
  const keys = Array.from({ length: KEYS }, () => make(0xffeedb, 4.7 / KEYS, 2048, 2));
  const skies = Array.from({ length: SKIES }, () => make(0xd6e2f2, 3.1 / SKIES, 1024, 1.5));

  // Light thrown back up by the table, which is what fills the shaded sides of the box.
  const bounce = new THREE.HemisphereLight(0x9fb0c4, 0xc79a74, 1.15);
  scene.add(bounce);

  return {
    /** Fit the shadows to the part of the table in use. */
    frame(radius: number) {
      for (const light of [...keys, ...skies]) {
        const c = light.shadow.camera;
        c.left = c.bottom = -radius;
        c.right = c.top = radius;
        c.updateProjectionMatrix();
        const texel = (radius * 2) / light.shadow.mapSize.x;
        // As far as the blur can reach down a sheet at this light's slant, or prints speckle.
        light.shadow.normalBias = texel * light.shadow.radius * (keys.includes(light) ? 1.1 : 1.7);
        light.shadow.bias = -0.00012;
      }
    },
    /** Sample set `n`. Set 0 is used for every moving frame. */
    sample(n: number) {
      keys.forEach((light, i) => {
        const r = Math.sqrt((i + fract(0.5 + n * 0.7548)) / KEYS) * KEY_SPREAD;
        const a = (i / KEYS + fract(n * 0.5698) ) * Math.PI * 2 + i * 0.6;
        light.position.copy(toWindow).addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r)
          .normalize().multiplyScalar(DISTANCE);
      });
      skies.forEach((light, i) => {
        // Cosine-weighted hemisphere, leaning towards the viewer so the near side of the box is lit.
        const r = Math.sqrt((i + fract(0.5 + n * 0.8191)) / SKIES) * 0.82;
        const a = (i * 0.381966 + fract(n * 0.6711)) * Math.PI * 2;
        light.position.set(Math.cos(a) * r - 0.12, Math.sqrt(1 - r * r), Math.sin(a) * r + 0.42)
          .normalize().multiplyScalar(DISTANCE);
      });
    },
    dispose() {
      [...keys, ...skies, bounce].forEach((l) => l.dispose());
    },
  };
}

/** A dim room with one bright window, for reflections on glossy paper. */
export function createRoom(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  const wall = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.16, 0.13, 0.11), side: THREE.BackSide });
  const pane = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8.4, 7.6) });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(40, 24, 40), wall);
  room.add(shell);
  const glass = new THREE.PlaneGeometry(5.2, 5.2);
  for (const x of [-1, 0, 1]) for (const y of [-0.5, 0.5]) {
    const m = new THREE.Mesh(glass, pane);
    m.position.copy(toWindow).multiplyScalar(17);
    m.lookAt(0, 0, 0);
    m.translateX(x * 5.8);
    m.translateY(y * 5.8);
    room.add(m);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0.015);
  pmrem.dispose();
  shell.geometry.dispose();
  glass.dispose();
  wall.dispose();
  pane.dispose();
  return target;
}
