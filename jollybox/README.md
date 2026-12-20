# JOLLYBOX

A working React + TypeScript + Motion Christmas tree decorator, built with Vite.

## Run

Node 20.19+ or 22.12+ recommended.

```sh
npm install
npm run dev
```

Open the local address printed by Vite. For a production bundle:

```sh
npm run build
npm run preview
```

## Decorating

Choose one of the ten supplied ornaments, then click or tap a green branch. The image follows its configured hanging anchor. Arrow keys move the placement preview; Enter places it. Escape or right-click cancels. Drag existing ornaments to reposition them. An invalid drop returns to the original branch.

Select an ornament to move, rotate, resize, duplicate, order or remove it. Arrow keys move a selection; Delete removes it. Undo/Redo also support Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z. Start Over and Surprise Me confirm before replacing decorations.

The mobile drawer offers Baubles, Ornaments and Lights tabs. Collapse it for more viewing room. The tree has its own independent image, SVG lights and ornament layers. Reduced-motion preferences disable ambient movement. A subtle breeze gently moves the branch texture and swings ornaments around their hanging anchors; selected ornaments pause while editing. The original tree image and stored positions remain unchanged. Brighter bulbs have colored halos and warm white centers. Use Wind strength (0–200%; above 100% adds a slightly wider sway and a fine, quick flutter) and Light brightness (0–150%) below the desktop lighting bar or in the mobile Lights tab. Changes persist with the tree and support Undo/Redo. Adjusting wind releases the current ornament selection so its movement is visible. Reduced-motion users can explicitly enable wind with the labeled checkbox. Tune shared light geometry in `src/appearance.ts`.

State is saved with version 2 (existing version 1 trees migrate automatically) in localStorage (`jollybox.scene.v1`). Save My Tree downloads a 2400 × 3000 PNG rendered from the actual saved scene, including background, tree, lights and ornaments. Animated lights export as a steady illuminated snapshot.

## Replace configuration

`src/assets.ts` centralizes exact asset paths, original dimensions, sizes, hanging anchors and rotation limits. All supplied PNGs and the supplied silhouette mask are preserved. `SilverGlitterBauble.png` is a silver teardrop in the original pack; its appearance is intentionally unchanged. No supporting image assets were missing. Editorial fonts use Google Fonts with system fallbacks.

`collectionConfig` in the same file controls the CTA and demo products. Replace its destination and products for a real store. Search currently searches ornament assets. Bag and wishlist explain the demo status; no checkout, payments, stock, accounts or backend are connected.

## Tests

```sh
npx playwright install chromium
npm test
```

The Playwright configuration permits `PLAYWRIGHT_CHROMIUM_EXECUTABLE` for an existing browser installation. Tests cover desktop and touch decoration, invalid placement/drop, editing, history, persistence, lights, PNG download, reset confirmation, automatic decoration and layout resizing.

## Notes

The image exporter uses the same normalized geometry as the editor, and exports a steady frame of lights. Browser storage is local to the device. Real-device Safari and Android testing is recommended before production launch.
