import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type Candle = Awaited<ReturnType<typeof loadCandle>>;

const FLAME_HEIGHT = 2.3;

/** Wooden Candlestick by Josh Dean, Poly Haven, CC0. Scanned in metres. */
export async function loadCandle(anisotropy: number) {
  const { scene: model } = await new GLTFLoader().loadAsync("/models/candlestick.glb");
  model.scale.setScalar(100);
  model.updateMatrixWorld(true);
  let tip = new THREE.Vector3(0, -Infinity, 0);
  const point = new THREE.Vector3();
  const near: THREE.Vector3[] = [];
  model.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    node.castShadow = node.receiveShadow = true;
    const material = node.material as THREE.MeshStandardMaterial;
    material.envMapIntensity = 0.45;
    for (const texture of [material.map, material.normalMap, material.roughnessMap]) if (texture) texture.anisotropy = anisotropy;
    const position = node.geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld);
      if (point.y > tip.y) tip = point.clone();
      if (point.y > 21.3) near.push(point.clone());
    }
  });
  // The wick bends, so the flame stands over the top of it.
  if (near.length) tip = near.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(near.length).setY(tip.y);

  const flameMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      varying float vHeight;
      void main() {
        vHeight = position.y / ${FLAME_HEIGHT.toFixed(2)};
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vView = -view.xyz;
        vNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      varying float vHeight;
      void main() {
        float body = pow(abs(dot(normalize(vNormal), normalize(vView))), 1.4);
        vec3 core = mix(vec3(5.0, 3.9, 2.4), vec3(3.0, 1.3, 0.38), smoothstep(0.3, 1.0, vHeight));
        vec3 color = mix(vec3(0.2, 0.3, 1.1), core, smoothstep(0.03, 0.2, vHeight));
        gl_FragColor = vec4(color * body * (1.0 - 0.5 * smoothstep(0.7, 1.0, vHeight)), 1.0);
      }`,
  });
  const profile = Array.from({ length: 18 }, (_, i) => {
    const t = i / 17;
    return new THREE.Vector2(0.4 * Math.sin(Math.PI * Math.pow(t, 0.5)), t * FLAME_HEIGHT);
  });
  const flame = new THREE.Mesh(new THREE.LatheGeometry(profile, 24), flameMaterial);
  flame.position.copy(tip).add(new THREE.Vector3(0, 0.1, 0));

  const halo = document.createElement("canvas");
  halo.width = halo.height = 128;
  const ctx = halo.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,190,110,1)");
  g.addColorStop(0.25, "rgba(255,150,70,0.35)");
  g.addColorStop(1, "rgba(255,120,40,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const haloTexture = new THREE.CanvasTexture(halo);
  const glowMaterial = new THREE.SpriteMaterial({
    map: haloTexture, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.32,
  });
  const glow = new THREE.Sprite(glowMaterial);
  glow.scale.setScalar(8);
  glow.position.copy(flame.position).add(new THREE.Vector3(0, 1, 0));

  const group = new THREE.Group();
  group.add(model, flame, glow);
  return {
    group,
    /** Where the light comes from, in the group's space. */
    flame: flame.position.clone().add(new THREE.Vector3(0, 0.9, 0)),
    dispose() {
      flameMaterial.dispose();
      glowMaterial.dispose();
      haloTexture.dispose();
      flame.geometry.dispose();
      model.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        node.geometry.dispose();
        const m = node.material as THREE.MeshStandardMaterial;
        [m.map, m.normalMap, m.roughnessMap].forEach((t) => t?.dispose());
        m.dispose();
      });
    },
  };
}
