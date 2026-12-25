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

/** Whether a tree has been saved in this browser (a first visit has none). */
export function hasSaved() {
  try {
    return !!localStorage.getItem(STORAGE_KEY);
  } catch {
    return false;
  }
}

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
  ornaments.push(topper(ornaments.length + 1));
  return { ...empty(), ornaments, light: (['gold', 'snow', 'rainbow'] as const)[Math.floor(Math.random() * 3)], mode: 'twinkle' };
}

/** Where the star sits: on the tip of the tree (fractions of the tree image), standing on it. */
const TOPPER = { x: 0.5, y: 0.035, anchor: { x: 0.5, y: 0.78 }, scale: 1.2 };

/**
 * How the tree starts on a first visit, so it is never bare: a star on top, and every
 * ornament hung somewhere, some twice, spread evenly over the branches.
 */
export function starter(valid: (x: number, y: number) => boolean): Ornament[] {
  const random = Math.random;
  // Every ornament once, about half of them twice (the star is already on top: once more at most).
  const picks = assets.flatMap((a) => (a.id !== 'ChristmasStar' && random() < 0.5 ? [a, a] : [a]));
  for (let i = picks.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [picks[i], picks[j]] = [picks[j], picks[i]];
  }
  // Slots over the branches, row by row (wider rows lower down), each nudged a little.
  const slots: { x: number; y: number }[] = [];
  for (let row = 0; row < 6; row++) {
    const count = row + 2;
    for (let col = 0; col < count; col++) {
      let x = 0.5 + (col - (count - 1) / 2) * 0.118 + (random() - 0.5) * 0.04;
      let y = 0.2 + row * 0.124 + (col % 2) * 0.03 + (random() - 0.5) * 0.02;
      for (let k = 0; k < 20 && !valid(x, y); k++) {
        x += (0.5 - x) * 0.1;
        y += 0.004;
      }
      if (valid(x, y)) slots.push({ x, y });
    }
  }
  // As many slots as ornaments, taken evenly through the list so no part of the tree is bare.
  const step = slots.length / Math.min(picks.length, slots.length);
  const ornaments = picks.slice(0, slots.length).map((asset, i) => {
    const slot = slots[Math.floor(i * step + random() * step * 0.6)] ?? slots[i];
    return { ...make(asset, slot.x, slot.y, i), rotation: (random() - 0.5) * 12, scale: 0.85 + random() * 0.1 };
  });
  ornaments.push(topper(ornaments.length + 1));
  return ornaments;
}

/** The star on top of the tree. */
function topper(layer: number): Ornament {
  return { ...make(byId.ChristmasStar, TOPPER.x, TOPPER.y, layer), anchor: TOPPER.anchor, scale: TOPPER.scale };
}

/**
 * Sparkles over the branches: little four-pointed glints that wink in and out, in the
 * tree image's fractions. Placed once from a fixed seed (the same tree every visit),
 * inside the tree's outline: it narrows towards the tip.
 */
export const sparkles = (() => {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: 46 }, () => {
    const y = 0.1 + random() * 0.8;
    const half = (0.04 + (y - 0.08) * 0.47) * 0.86;
    return { x: 0.5 + (random() * 2 - 1) * half, y, size: 1.3 + random() * 1.3, delay: random() * 4.5, duration: 2.6 + random() * 2.4 };
  });
})();
