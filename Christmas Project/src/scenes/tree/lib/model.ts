import { MAX_WIND } from './appearance';
import { assets, byId, type Asset } from './assets';

export type Ornament = {
  id: string;
  assetId: string;
  src: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  anchor: { x: number; y: number };
  layer: number;
};

export type LightColor = 'off' | 'snow' | 'gold' | 'rainbow';
export type LightMode = 'steady' | 'twinkle' | 'wave';

export type Scene = {
  ornaments: Ornament[];
  light: LightColor;
  mode: LightMode;
  windStrength: number;
  brightness: number;
  allowWindMotion: boolean;
};

export const empty = (): Scene => ({ ornaments: [], light: 'off', mode: 'steady', windStrength: 35, brightness: 100, allowWindMotion: false });

export const STORAGE_KEY = 'christmas-project.tree.v1';

/**
 * The tree's lighting and wind are set for the visitor (there are no controls): golden
 * twinkling lights at 120% and the wind at 200%. Ornaments are still theirs to arrange.
 */
export const FIXED_LOOK = { light: 'gold', mode: 'twinkle', brightness: 120, windStrength: 200 } as const satisfies Partial<Scene>;

export const withFixedLook = (scene: Scene): Scene => ({ ...scene, ...FIXED_LOOK });

/** Restores the saved tree, discarding anything malformed. */
export function load(): Scene {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (![1, 2].includes(saved?.version)) return empty();
    const value = saved.scene;
    if (!['off', 'snow', 'gold', 'rainbow'].includes(value.light) || !['steady', 'twinkle', 'wave'].includes(value.mode) || !Array.isArray(value.ornaments)) return empty();
    return {
      ...value,
      windStrength: Number.isFinite(value.windStrength) ? Math.max(0, Math.min(MAX_WIND, value.windStrength)) : 35,
      brightness: Number.isFinite(value.brightness) ? Math.max(0, Math.min(150, value.brightness)) : 100,
      allowWindMotion: value.allowWindMotion === true,
      ornaments: value.ornaments
        .filter(
          (o: Ornament) =>
            byId[o.assetId] &&
            [o.x, o.y, o.scale, o.rotation, o.layer, o.anchor?.x, o.anchor?.y].every(Number.isFinite) &&
            o.x >= 0 && o.x <= 1 && o.y >= 0 && o.y <= 1 && o.scale >= 0.5 && o.scale <= 1.8,
        )
        .map((o: Ornament) => ({ ...o, src: byId[o.assetId].src })),
    };
  } catch {
    return empty();
  }
}

/** Fired on window whenever the tree is saved, so other scenes showing it can follow. */
export const TREE_SAVED = 'christmas-project:tree-saved';

export function save(scene: Scene) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, scene }));
  window.dispatchEvent(new Event(TREE_SAVED));
}

export function make(asset: Asset, x: number, y: number, layer: number): Ornament {
  return { id: crypto.randomUUID(), assetId: asset.id, src: asset.src, x, y, scale: 1, rotation: 0, anchor: { ...asset.anchor }, layer };
}

export const lightColors: Record<LightColor, string[]> = {
  off: ['#fff'],
  snow: ['#dceeff'],
  gold: ['#ffe5a0'],
  rainbow: ['#ff7777', '#8affb4', '#ffe79a', '#99caff'],
};

/** Six garland rows of bulbs, as fractions of the tree image. */
export const garlands = Array.from({ length: 6 }, (_, row) => {
  const y = 0.16 + row * 0.129;
  const half = 0.055 + row * 0.061;
  return Array.from({ length: 9 + row * 3 }, (_, i) => {
    const t = i / (8 + row * 3);
    return { x: 0.5 - half + 2 * half * t, y: y + Math.sin(t * Math.PI) * 0.043 };
  });
});

/** A balanced, randomly decorated tree. */
export function surprise(valid: (x: number, y: number) => boolean): Scene {
  const ornaments: Ornament[] = [];
  for (let row = 0; row < 6; row++) {
    const count = row + 2;
    for (let col = 0; col < count; col++) {
      let x = 0.5 + (col - (count - 1) / 2) * 0.113;
      let y = 0.16 + row * 0.127 + (col % 2) * 0.035;
      for (let k = 0; k < 20 && !valid(x, y); k++) {
        x += (0.5 - x) * 0.1;
        y += 0.004;
      }
      if (valid(x, y)) {
        const asset = assets[Math.floor(Math.random() * assets.length)];
        ornaments.push({ ...make(asset, x, y, ornaments.length), rotation: (Math.random() - 0.5) * 14, scale: 0.85 });
      }
    }
  }
  return { ...empty(), ornaments, light: (['gold', 'snow', 'rainbow'] as const)[Math.floor(Math.random() * 3)], mode: 'twinkle' };
}
