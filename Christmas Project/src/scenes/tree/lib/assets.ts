/**
 * Ornament catalogue. `width`/`height` are the original artwork's pixel size (used only
 * for aspect ratio), `size` is the width as a fraction of the tree, and `anchor` is the
 * hanging point as a fraction of the image. Values are the jollybox originals.
 */
export type Asset = {
  id: string;
  name: string;
  category: 'baubles' | 'ornaments';
  src: string;
  width: number;
  height: number;
  size: number;
  anchor: { x: number; y: number };
  rotationLimit: number;
};

type Entry = [id: string, name: string, category: Asset['category'], width: number, height: number, size: number, anchorX: number, anchorY: number];

const entries: Entry[] = [
  ['RedBauble', 'Red Bauble', 'baubles', 1263, 1245, 0.103, 0.49, 0.027],
  ['GoldGlitterBauble', 'Gold Glitter Bauble', 'baubles', 1254, 1254, 0.103, 0.49, 0.018],
  ['SilverBauble', 'Silver Bauble', 'baubles', 1254, 1254, 0.103, 0.49, 0.015],
  ['RedTeardropBauble', 'Red Teardrop Bauble', 'baubles', 1024, 1536, 0.078, 0.5, 0.035],
  ['GoldTeardropBauble', 'Gold Teardrop Bauble', 'baubles', 887, 1774, 0.067, 0.49, 0.012],
  ['SilverGlitterBauble', 'Silver Glitter Bauble', 'baubles', 887, 1774, 0.067, 0.48, 0.025],
  ['CandyCane', 'Candy Cane', 'ornaments', 1158, 1358, 0.099, 0.66, 0.025],
  ['TreeOrnament', 'Tree Ornament', 'ornaments', 1100, 1430, 0.104, 0.5, 0.018],
  ['SantaOrnaments', 'Santa Ornaments', 'ornaments', 791, 876, 0.115, 0.52, 0.018],
  ['ChristmasStar', 'Christmas Star', 'ornaments', 791, 849, 0.112, 0.5, 0.025],
];

export const assets: Asset[] = entries.map(([id, name, category, width, height, size, x, y]) => ({
  id,
  name,
  category,
  src: `/assets/ornaments/${id}.webp`,
  width,
  height,
  size,
  anchor: { x, y },
  rotationLimit: 180,
}));

export const byId: Record<string, Asset> = Object.fromEntries(assets.map((asset) => [asset.id, asset]));

export const TREE_WIDTH = 1148;
export const TREE_HEIGHT = 1371;
export const treeSrc = '/assets/tree/christmas-tree.webp';
export const maskSrc = '/assets/tree/tree-mask.svg';

export const roomSrc = '/assets/tree/room.jpg';

/** Everything the scene needs before it is shown. */
export const treeSceneAssets = [roomSrc, treeSrc, maskSrc, ...assets.map((asset) => asset.src)];
