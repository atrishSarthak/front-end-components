import * as THREE from "three";

const KEYS = 4;
const ROOM = 4;
const DISTANCE = 190;
const LAMP_SPREAD = 0.1; // the lampshade's apparent half-width, in radians
/** A shaded lamp off to the left, a little behind the table. */
const toLamp = new THREE.Vector3(-0.62, 0.74, -0.26).normalize();
const side = new THREE.Vector3().crossVectors(toLamp, new THREE.Vector3(0, 1, 0)).normalize();
const up = new THREE.Vector3().crossVectors(side, toLamp);

const fract = (v: number) => v - Math.floor(v);

/**
 * A lamp, the room and a candle. Several shadowed lights sample each area light, and every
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
  const keys = Array.from({ length: KEYS }, () => make(0xffe4c8, 3.6 / KEYS, 2048, 2));
  const room = Array.from({ length: ROOM }, () => make(0xbcc0c8, 1.7 / ROOM, 1024, 1.5));
  const bounce = new THREE.HemisphereLight(0x4e4c50, 0x7a5a44, 0.6);
  scene.add(bounce);

  const flame = new THREE.PointLight(0xffa456, 200, 0, 2);
  flame.castShadow = true;
  flame.shadow.mapSize.set(1024, 1024);
  flame.shadow.camera.near = 0.5;
  flame.shadow.camera.far = 240;
  flame.shadow.bias = -0.001;
  flame.shadow.normalBias = 0.06;
  flame.shadow.radius = 2;
  scene.add(flame);
  const flameAt = new THREE.Vector3();

  return {
    /** Fit the shadows to the part of the table in use. */
    frame(radius: number) {
      for (const light of [...keys, ...room]) {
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
    placeFlame(at: THREE.Vector3) {
      flameAt.copy(at);
      flame.position.copy(at);
    },
    /** Sample set `n`. Set 0 is used for every moving frame. */
    sample(n: number) {
      keys.forEach((light, i) => {
        const r = Math.sqrt((i + fract(0.5 + n * 0.7548)) / KEYS) * LAMP_SPREAD;
        const a = (i / KEYS + fract(n * 0.5698)) * Math.PI * 2 + i * 0.6;
        light.position.copy(toLamp).addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r)
          .normalize().multiplyScalar(DISTANCE);
      });
      room.forEach((light, i) => {
        // Cosine-weighted hemisphere, leaning towards the viewer so the near side of the box is lit.
        const r = Math.sqrt((i + fract(0.5 + n * 0.8191)) / ROOM) * 0.82;
        const a = (i * 0.381966 + fract(n * 0.6711)) * Math.PI * 2;
        light.position.set(Math.cos(a) * r - 0.12, Math.sqrt(1 - r * r), Math.sin(a) * r + 0.42)
          .normalize().multiplyScalar(DISTANCE);
      });
      // The flame is about a centimetre across.
      const a = fract(n * 0.618) * Math.PI * 2, r = Math.sqrt(fract(n * 0.7548 + 0.3)) * 0.3;
      flame.position.set(flameAt.x + Math.cos(a) * r, flameAt.y + (fract(n * 0.5698) - 0.5) * 0.6, flameAt.z + Math.sin(a) * r);
    },
    dispose() {
      [...keys, ...room, bounce, flame].forEach((l) => l.dispose());
    },
  };
}

/** A dim room with a lamp in it, for reflections on glossy paper. */
export function createRoom(renderer: THREE.WebGLRenderer) {
  const space = new THREE.Scene();
  const wall = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.085, 0.065, 0.05), side: THREE.BackSide });
  const shade = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.3, 2.6) });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(40, 24, 40), wall);
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(3.4, 32), shade);
  lamp.position.copy(toLamp).multiplyScalar(17);
  lamp.lookAt(0, 0, 0);
  space.add(shell, lamp);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(space, 0.02);
  pmrem.dispose();
  shell.geometry.dispose();
  lamp.geometry.dispose();
  wall.dispose();
  shade.dispose();
  return target;
}
