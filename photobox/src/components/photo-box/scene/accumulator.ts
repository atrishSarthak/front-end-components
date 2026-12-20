import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

/** Averages successive frames of a still scene, then develops the result to the screen. */
export class Accumulator {
  private readonly frame = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  private readonly total = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  private readonly blend = new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms: {
        map: { value: this.frame.texture }, weight: { value: 1 }, part: { value: 1 },
        now: { value: null }, before: { value: null }, texel: { value: new THREE.Vector2() },
      },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform sampler2D map;
        uniform sampler2D now;
        uniform sampler2D before;
        uniform vec2 texel;
        uniform float weight;
        uniform float part;
        varying vec2 vUv;
        float marked(sampler2D mask) {
          float m = texture2D(mask, vUv).r;
          m = max(m, max(texture2D(mask, vUv + vec2(texel.x, 0.0)).r, texture2D(mask, vUv - vec2(texel.x, 0.0)).r));
          return max(m, max(texture2D(mask, vUv + vec2(0.0, texel.y)).r, texture2D(mask, vUv - vec2(0.0, texel.y)).r));
        }
        void main() {
          // Where something moves, this frame counts for most, and a little of the last keeps its
          // shadows from flickering. Where it just moved away from, this frame replaces the old: no trails.
          float here = marked(now), left = marked(before) * (1.0 - here);
          gl_FragColor = vec4(min(texture2D(map, vUv * part).rgb, vec3(24.0)), max(weight, max(0.6 * here, left)));
        }`,
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    }),
  );
  private readonly develop = new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms: { map: { value: this.total.texture }, aspect: { value: 1 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform sampler2D map;
        uniform float aspect;
        varying vec2 vUv;
        float noise(vec2 p) {
          vec3 q = fract(vec3(p.xyx) * 0.1031);
          q += dot(q, q.yzx + 33.33);
          return fract((q.x + q.y) * q.z);
        }
        void main() {
          vec3 color = texture2D(map, vUv).rgb;
          vec2 p = (vUv - 0.5) * vec2(min(aspect, 1.6), 1.0) * 1.25;
          color *= mix(1.0, 0.42, smoothstep(0.35, 1.15, length(p)));
          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += (noise(gl_FragCoord.xy) - 0.5) * 0.012;
        }`,
      depthTest: false, depthWrite: false,
    }),
  );

  /** Where moving objects are this frame and the last, at half resolution. */
  private readonly masks = [new THREE.WebGLRenderTarget(1, 1), new THREE.WebGLRenderTarget(1, 1)];
  private readonly white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  private latest = 0;

  constructor(private readonly renderer: THREE.WebGLRenderer) {}

  /** Draws objects on `layer` in white, or nothing, into the newer mask. */
  private mark(scene: THREE.Scene, camera: THREE.Camera, layer: number | null) {
    const { renderer } = this;
    this.latest ^= 1;
    renderer.setRenderTarget(this.masks[this.latest]);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    if (layer === null) return;
    const { background, overrideMaterial } = scene;
    const layers = camera.layers.mask;
    scene.background = null;
    scene.overrideMaterial = this.white;
    camera.layers.set(layer);
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = false;
    renderer.render(scene, camera);
    renderer.autoClear = true;
    renderer.shadowMap.autoUpdate = true;
    camera.layers.mask = layers;
    scene.background = background;
    scene.overrideMaterial = overrideMaterial;
  }

  setSize(width: number, height: number) {
    this.frame.setSize(width, height);
    this.total.setSize(width, height);
    for (const mask of this.masks) mask.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
    (this.blend.material as THREE.ShaderMaterial).uniforms.texel.value.set(2 / width, 2 / height);
    (this.develop.material as THREE.ShaderMaterial).uniforms.aspect.value = width / height;
  }

  /**
   * `weight` is this frame's share of the average (1 replaces it). `part` is the share of full
   * resolution to draw at. Objects on `moving` are drawn afresh rather than blended. With `area`
   * (in pixels), only that part of the picture is drawn and the rest is left as it is.
   */
  render(
    scene: THREE.Scene, camera: THREE.Camera, weight: number, part: number,
    moving: number | null = null, area: THREE.Vector4 | null = null,
  ) {
    const { renderer, frame, total } = this;
    const width = Math.round(frame.width * part), height = Math.round(frame.height * part);
    frame.viewport.set(0, 0, width, height);
    if (area) frame.scissor.copy(area);
    else frame.scissor.set(0, 0, width, height);
    frame.scissorTest = part < 1 || area !== null;
    total.scissor.copy(frame.scissor);
    total.scissorTest = area !== null;
    renderer.setRenderTarget(this.frame);
    renderer.render(scene, camera);
    this.mark(scene, camera, moving);
    const { uniforms } = this.blend.material as THREE.ShaderMaterial;
    uniforms.weight.value = weight;
    uniforms.part.value = part;
    uniforms.now.value = this.masks[this.latest].texture;
    uniforms.before.value = this.masks[this.latest ^ 1].texture;
    renderer.setRenderTarget(this.total);
    renderer.autoClear = false;
    this.blend.render(renderer);
    renderer.autoClear = true;
    renderer.setRenderTarget(null);
    this.develop.render(renderer);
  }

  dispose() {
    this.frame.dispose();
    this.total.dispose();
    this.masks.forEach((mask) => mask.dispose());
    this.white.dispose();
    for (const quad of [this.blend, this.develop]) {
      (quad.material as THREE.Material).dispose();
      quad.dispose();
    }
  }
}
