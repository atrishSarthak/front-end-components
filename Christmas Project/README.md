# Christmas Project

A one-page Christmas gift for a friend who is far away. It plays as a sequence of scenes:

1. **Preloader**: the Merry Christmas sticker peels on, then curved panels sweep up to reveal the tree.
2. **Tree**: decorate a Christmas tree, with ornaments, lights and wind, while snow falls.
3. Booth, letter and gift box are next.

```
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build
```

## Where things come from

| Piece | Source experiment | What changed |
|---|---|---|
| Preloader | `PreLoader logo sticker` | Round `ChristmasLogo.png` (cut to its circle, which also drops the watermark), token colours on the sweep panels, the sweep waits until the tree has loaded, plus a reduced-motion version. The sticker physics and timings are unchanged. |
| Tree | `jollybox` | Store header/nav, shop sections, footer and search removed. jollybox's own snow removed. The PNG export carries the Christmas branding. Decorating, lights, wind, undo/redo and saving behave as before. |
| Snow | `snow-fall` | Same engine and settings, typed. |

## Structure

```
src/
  main.tsx                 entry: fonts, tokens, base styles
  app/Experience.tsx       directs the scenes; owns the persistent layers
  config/site.ts           all personal copy (names, text) in one place
  styles/                  tokens.css (palette, type, motion, z-layers), base.css, fonts.ts
  components/              shared, persistent layers
    Atmosphere/            warm glow, vignette, film grain
    SnowFall/              two-canvas snow: far flakes behind, near flakes in front
  scenes/                  one folder per scene, self-contained
    preloader/             Preloader.tsx, sticker.ts (peel physics), timeline.ts, preloader.css
    tree/                  TreeScene.tsx, components/, lib/ (assets, model, export), tree.css
  hooks/  lib/             small shared helpers (reduced motion, preloading)
public/assets/             brand/, tree/, ornaments/ (WebP; about 1.6 MB, down from 16 MB of PNG)
```

**Adding a scene:** create `src/scenes/<name>/` with an `index.ts` that exports the component, scope its CSS under one root class, use the variables in `styles/tokens.css`, and add the scene to `Experience.tsx`.

**Layers (z-index, from `tokens.css`):** far snow 1 → scene 2 → near snow 3 → grain 4 → UI 100 → preloader 500.
