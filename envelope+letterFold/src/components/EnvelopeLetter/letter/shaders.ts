/** Grain and hand-written creases from the paper-letter-reveal experiment. */
export const paperVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying float vFacing;

  void main() {
    vUv = uv;
    vFacing = abs(normalize(normalMatrix * normal).z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const paperChunk = /* glsl */ `
  const float GRAIN_STRENGTH = 0.1;
  uniform vec2 uGrainOrigin;
  varying float vFacing;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Measured from the sheet, so the grain travels with the paper.
  float grain() {
    return hash(gl_FragCoord.xy - uGrainOrigin) * GRAIN_STRENGTH;
  }

  // A panel dims slightly as it turns away from the viewer.
  float turnShade() {
    return mix(0.88, 1.0, vFacing);
  }
`;

export const frontFragmentShader = /* glsl */ `
  uniform sampler2D uTexture;
  varying vec2 vUv;

  ${paperChunk}

  float noise(float x, float seed) {
    float i = floor(x);
    float f = fract(x);
    float u = f * f * (3.0 - 2.0 * f);
    return mix(hash(vec2(i, seed)), hash(vec2(i + 1.0, seed)), u);
  }

  float foldCrease(vec2 uv, float foldY, float seed) {
    float tilt = (hash(vec2(seed, 91.0)) - 0.5) * 0.012 * (uv.x - 0.5);

    float wobble =
      (noise(uv.x * 2.5, seed) - 0.5) * 0.012 +
      (noise(uv.x * 9.0, seed + 7.0) - 0.5) * 0.005 +
      (noise(uv.x * 37.0, seed + 13.0) - 0.5) * 0.0015;

    float depth = mix(0.35, 1.4, noise(uv.x * 6.0, seed + 19.0));
    float d = uv.y - (foldY + tilt + wobble);

    float crease = exp(-pow(d / 0.0018, 2.0)) * 0.2 * depth;
    float shadow = exp(-pow((d + 0.009) / 0.012, 2.0)) * 0.065 * depth;
    float highlight = exp(-pow((d - 0.0042) / 0.006, 2.0)) * 0.055;

    return -crease - shadow + highlight;
  }

  void main() {
    vec3 color = texture2D(uTexture, vUv).rgb;
    float creases = foldCrease(vUv, 0.6667, 3.0) + foldCrease(vUv, 0.3333, 11.0);
    gl_FragColor = vec4((color - grain() + creases) * turnShade(), 1.0);
  }
`;

export const backFragmentShader = /* glsl */ `
  uniform vec3 uPaper;

  ${paperChunk}

  void main() {
    gl_FragColor = vec4((uPaper - grain()) * turnShade(), 1.0);
  }
`;

export const shadowVertexShader = /* glsl */ `
  varying vec2 vPoint;

  void main() {
    vPoint = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** The original card's three-part shadow, following the opened length of the sheet. */
export const shadowFragmentShader = /* glsl */ `
  uniform vec2 uCentre;
  uniform vec2 uHalfSize;
  varying vec2 vPoint;

  float edge(float d, float blur) {
    return smoothstep(blur, -blur, d);
  }

  float box(vec2 offset, float blur) {
    vec2 p = abs(vPoint - uCentre - offset) - uHalfSize;
    return edge(p.x, blur) * edge(p.y, blur);
  }

  void main() {
    float a = box(vec2(0.0, -2.0), 2.0) * 0.125
      + box(vec2(2.0, -7.0), 10.0) * 0.08
      + box(vec2(10.0, -22.0), 40.0) * 0.11;
    gl_FragColor = vec4(vec3(0.396, 0.337, 0.22), a);
  }
`;
