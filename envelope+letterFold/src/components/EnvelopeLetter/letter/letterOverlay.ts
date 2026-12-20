import * as THREE from "three";
import { LETTER } from "../dimensions";
import { createFoldedLetter } from "./foldedLetter";

export type LetterState = {
  width: number;
  height: number;
  visible: boolean;
  /** Centre of the folded packet, in pixels from the stage centre. Up is positive. */
  x: number;
  y: number;
  /** Clockwise degrees, as in CSS. */
  angle: number;
  scale: number;
  first: number;
  second: number;
  zIndex: number;
};

/** A transparent canvas in the stage. Its z-index puts the letter inside or above the envelope. */
export function createLetterOverlay(stage: HTMLElement, image: HTMLCanvasElement, onContextLost: () => void) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  const pixelRatio = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.className = "li-letter-canvas";
  canvas.setAttribute("aria-hidden", "true");
  stage.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const paperColor = getComputedStyle(stage).getPropertyValue("--li-letter-paper").trim();
  const letter = createFoldedLetter(image, paperColor, renderer.capabilities.getMaxAnisotropy());
  scene.add(letter.group);

  let width = 0, height = 0;

  /** One unit at z = 0 is one CSS pixel, so the sheet lines up with the DOM envelope. */
  function updateCamera(scale: number) {
    const distance = LETTER.height * scale * 1.5;
    camera.near = distance * 0.3;
    camera.far = distance * 2;
    camera.position.z = distance;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / 2 / distance));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function render(state: LetterState) {
    canvas.style.visibility = state.visible ? "visible" : "hidden";
    if (!state.visible) return;
    if (state.width !== width || state.height !== height) {
      ({ width, height } = state);
      renderer.setSize(width, height, false);
    }
    canvas.style.zIndex = String(state.zIndex);
    updateCamera(state.scale);
    letter.group.position.set(state.x, state.y, 0);
    letter.group.rotation.z = -THREE.MathUtils.degToRad(state.angle);
    letter.group.scale.setScalar(state.scale);
    letter.grainOrigin.set(
      Math.round((width / 2 + state.x) * pixelRatio),
      Math.round((height / 2 + state.y) * pixelRatio),
    );
    letter.setFolds(state.first, state.second);
    renderer.render(scene, camera);
  }

  const handleContextLost = (event: Event) => {
    event.preventDefault();
    onContextLost();
  };
  canvas.addEventListener("webglcontextlost", handleContextLost);

  return {
    render,
    dispose() {
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      letter.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
