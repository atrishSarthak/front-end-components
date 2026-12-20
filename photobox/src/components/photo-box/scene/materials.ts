import * as THREE from "three";
import { shadeByWindow } from "./lighting";

export type Materials = Awaited<ReturnType<typeof loadMaterials>>;

/** Scans: Wood Table Worn and Book Pattern, Poly Haven, CC0. */
export async function loadMaterials(anisotropy: number) {
  const loader = new THREE.TextureLoader();
  const load = async (name: string, color = false) => {
    const texture = await loader.loadAsync(`/materials/${name}.jpg`);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = anisotropy;
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  const [tableColor, tableNormal, tableArm, clothNormal, clothArm] = await Promise.all([
    load("table-color", true), load("table-normal"), load("table-arm"), load("cloth-normal"), load("cloth-arm"),
  ]);

  const table = new THREE.MeshStandardMaterial({
    color: 0xd9d3d0, map: tableColor, normalMap: tableNormal, roughnessMap: tableArm,
    normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.92, envMapIntensity: 0.7,
  });
  const cloth = new THREE.MeshStandardMaterial({
    color: 0x46666b, normalMap: clothNormal, roughnessMap: clothArm, aoMap: clothArm, aoMapIntensity: 1,
    normalScale: new THREE.Vector2(1.5, 1.5), envMapIntensity: 0.9,
  });
  // Dye sits unevenly in woven cloth: the gaps between threads read darker.
  cloth.onBeforeCompile = (shader) => {
    shadeByWindow(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <aomap_fragment>",
      "#include <aomap_fragment>\nreflectedLight.directDiffuse *= mix(0.45, 1.0, ambientOcclusion);",
    );
  };
  const liner = new THREE.MeshStandardMaterial({ color: 0xcfc4ae, roughness: 0.95, envMapIntensity: 0.2 });
  const paperEdge = new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.9, envMapIntensity: 0.2 });

  for (const material of [table, liner, paperEdge]) material.onBeforeCompile = shadeByWindow;

  return {
    table, cloth, liner, paperEdge,
    dispose() {
      [table, cloth, liner, paperEdge].forEach((m) => m.dispose());
      [tableColor, tableNormal, tableArm, clothNormal, clothArm].forEach((t) => t.dispose());
    },
  };
}
