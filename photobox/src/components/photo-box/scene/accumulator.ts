import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

/** Averages successive frames of a still scene, then develops the result to the screen. */
export class Accumulator {
  private readonly frame = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  private readonly total = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  private readonly blend = new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms: { map: { value: this.frame.texture }, weight: { value: 1 }, part: { value: 1 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader:
        "uniform sampler2D map; uniform float weight; uniform float part; varying vec2 vUv; void main() { gl_FragColor = vec4(min(texture2D(map, vUv * part).rgb, vec3(24.0)), weight); }",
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

  constructor(private readonly renderer: THREE.WebGLRenderer) {}

  setSize(width: number, height: number) {
    this.frame.setSize(width, height);
    this.total.setSize(width, height);
    (this.develop.material as THREE.ShaderMaterial).uniforms.aspect.value = width / height;
  }

  /**
   * `count` is how many frames, this one included, the average now holds. `part` is the share
   * of full resolution to draw at.
   */
  render(scene: THREE.Scene, camera: THREE.Camera, count: number, part: number) {
    const { renderer, frame } = this;
    const width = Math.round(frame.width * part), height = Math.round(frame.height * part);
    frame.viewport.set(0, 0, width, height);
    frame.scissor.set(0, 0, width, height);
    frame.scissorTest = part < 1;
    renderer.setRenderTarget(this.frame);
    renderer.render(scene, camera);
    const { uniforms } = this.blend.material as THREE.ShaderMaterial;
    uniforms.weight.value = 1 / count;
    uniforms.part.value = part;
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
    for (const quad of [this.blend, this.develop]) {
      (quad.material as THREE.Material).dispose();
      quad.dispose();
    }
  }
}
