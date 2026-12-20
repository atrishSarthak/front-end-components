import * as THREE from "three";
import type { Materials } from "./materials";
import { PoseSpring, ScalarSpring } from "./springs";

/** A sheet of paper that bows: a glossy photo strip, or the matte card. */
export class Print {
  readonly group = new THREE.Group();
  readonly pose = new PoseSpring(8.5, 0.92);
  readonly curl: ScalarSpring;
  /** Curvature at rest. Booth strips curl along their length. */
  readonly restCurl: number;
  readonly mesh: THREE.Mesh;
  private readonly flat: Float32Array;
  private readonly flatNormals: Float32Array;
  private readonly bend: { x: number; y: number };
  private drawnCurl = NaN;

  constructor(
    readonly index: number,
    readonly width: number,
    readonly height: number,
    private readonly front: THREE.Texture,
    private readonly back: THREE.Texture,
    materials: Materials,
    finish: "gloss" | "matte",
  ) {
    const gloss = finish === "gloss";
    this.restCurl = gloss ? (height > width ? 0.0065 : 0.0022) : 0.0012;
    this.curl = new ScalarSpring(this.restCurl, 16, 0.42);
    const geometry = new THREE.BoxGeometry(width, height, gloss ? 0.03 : 0.05, 16, 28, 1);
    this.flat = geometry.attributes.position.array.slice() as Float32Array;
    this.flatNormals = geometry.attributes.normal.array.slice() as Float32Array;
    // Each sheet bows along its own slightly diagonal grain.
    const grain = Math.sin(index * 5.3) * 0.25 + (width > height ? 0 : Math.PI / 2);
    this.bend = { x: Math.cos(grain), y: Math.sin(grain) };
    const picture = gloss
      ? new THREE.MeshPhysicalMaterial({ map: front, roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.26, envMapIntensity: 0.6 })
      : new THREE.MeshStandardMaterial({ map: front, roughness: 0.88, envMapIntensity: 0.25 });
    const paper = new THREE.MeshStandardMaterial({ map: back, roughness: 0.88, envMapIntensity: 0.25 });
    const edge = materials.paperEdge;
    this.mesh = new THREE.Mesh(geometry, [edge, edge, edge, edge, picture, paper]);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.userData.print = this;
    this.group.add(this.mesh);
    this.sync();
  }

  sync() {
    this.group.position.copy(this.pose.position);
    this.group.quaternion.copy(this.pose.rotation);
    const k = this.curl.value;
    if (Math.abs(k - this.drawnCurl) < 2e-5) return;
    this.drawnCurl = k;
    const { position, normal } = this.mesh.geometry.attributes as Record<string, THREE.BufferAttribute>;
    const { x: bx, y: by } = this.bend;
    const safe = Math.abs(k) < 1e-6 ? 1e-6 : k;
    for (let i = 0; i < position.count; i++) {
      const x = this.flat[i * 3], y = this.flat[i * 3 + 1], z = this.flat[i * 3 + 2];
      const s = x * bx + y * by;
      const sin = Math.sin(safe * s), cos = Math.cos(safe * s);
      const slide = sin / safe - s - z * sin;
      position.setXYZ(i, x + bx * slide, y + by * slide, (1 - cos) / safe + z * cos);
      const nx = this.flatNormals[i * 3], ny = this.flatNormals[i * 3 + 1], nz = this.flatNormals[i * 3 + 2];
      const ns = nx * bx + ny * by;
      const turned = ns * cos - nz * sin - ns;
      normal.setXYZ(i, nx + bx * turned, ny + by * turned, ns * sin + nz * cos);
    }
    position.needsUpdate = normal.needsUpdate = true;
    this.mesh.geometry.computeBoundingSphere();
    this.mesh.geometry.computeBoundingBox();
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material[]).slice(4).forEach((m) => m.dispose());
    this.front.dispose();
    this.back.dispose();
  }
}
