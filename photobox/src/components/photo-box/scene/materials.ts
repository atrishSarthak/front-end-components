import * as THREE from "three";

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
    color: 0x7c2223, normalMap: clothNormal, roughnessMap: clothArm, aoMap: clothArm, aoMapIntensity: 1,
    normalScale: new THREE.Vector2(1.5, 1.5), envMapIntensity: 0.9,
  });
  // Dye sits unevenly in woven cloth: the gaps between threads read darker.
  cloth.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <aomap_fragment>",
      "#include <aomap_fragment>\nreflectedLight.directDiffuse *= mix(0.45, 1.0, ambientOcclusion);",
    );
  };
  // Cotton grosgrain: the same kind of weave, much finer.
  const rib = clothNormal.clone();
  rib.repeat.set(2.5, 2.5);
  const ribbon = new THREE.MeshPhysicalMaterial({
    color: 0xf1e7d4, normalMap: rib, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.62,
    sheen: 0.7, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xfff1dc), envMapIntensity: 0.5,
  });
  const twine = new THREE.MeshStandardMaterial({ color: 0xc9b48e, roughness: 0.95, envMapIntensity: 0.2 });
  const kraftEdge = new THREE.MeshStandardMaterial({ color: 0x9a7650, roughness: 0.95, envMapIntensity: 0.2 });
  const liner = new THREE.MeshStandardMaterial({ color: 0xd8cdb8, roughness: 0.95, envMapIntensity: 0.2 });
  const paperEdge = new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.9, envMapIntensity: 0.2 });

  return {
    table, cloth, ribbon, twine, kraftEdge, liner, paperEdge,
    dispose() {
      [table, cloth, ribbon, twine, kraftEdge, liner, paperEdge].forEach((m) => m.dispose());
      [tableColor, tableNormal, tableArm, clothNormal, clothArm, rib].forEach((t) => t.dispose());
    },
  };
}
