# Photo box

A cloth-covered box of photographs on a wooden table, in real 3D. Lift the lid and the prints are
laid out around it. Next.js, Tailwind and three.js.

```
npm install
npm run dev
```

- Click the box, or "Open the box", to open it.
- Drag a print to move it. Drop it over the box to put it back in.
- Click a print to pick it up, click it again to turn it over, and click the table to put it down.
- Arrow keys go through the prints. Escape puts down a print, then closes the box.

## Use it with your own photos

Put the pictures in `public/photos` (3:2, about 1500 px wide) and list them as in
`src/data/iceland.ts`. The component fills its parent.

```tsx
<PhotoBox photos={photos} title="Iceland" subtitle="Summer, eight prints" />
```

It holds up to eight prints. The first seven are laid out and the eighth stays in the box.

## How it is put together

| File in `src/components/photo-box` | What it does |
| --- | --- |
| `PhotoBox.tsx` | React component: buttons, captions, keyboard, fallback without WebGL |
| `scene/PhotoBoxScene.ts` | Movement, picking, dragging and the render loop |
| `scene/layout.ts` | Where everything lies, for wide and tall screens |
| `scene/lighting.ts` | The window and the light of the room |
| `scene/accumulator.ts` | Averages still frames, which gives the soft shadows |
| `scene/box.ts`, `sweep.ts`, `print.ts` | The box and the bending prints |
| `scene/artwork.ts` | Print borders, handwriting and the label |

Rendering stops once the picture has settled. During movement the resolution drops if the machine
cannot keep up.

## Credits

Materials from [Poly Haven](https://polyhaven.com), CC0: Wood Table Worn (Dimitrios Savva, Rico
Cilliers) and Book Pattern (Rob Tuytel).

Photographs from [Unsplash](https://unsplash.com/license), under the Unsplash licence:

| File | Photographer |
| --- | --- |
| `reykjavik.jpg` | [Jeff Sheldon](https://unsplash.com/photos/ICfoiW1d_90) |
| `vik-church.jpg` | [Jeff Sheldon](https://unsplash.com/photos/4IPe3tnBKK0) |
| `solheimasandur.jpg` | [Jeff Sheldon](https://unsplash.com/photos/uWwN03Mg4Wg) |
| `waterfall.jpg` | [Jeff Sheldon](https://unsplash.com/photos/SdSc4sWVMRU) |
| `reynisdrangar.jpg` | [Annie Spratt](https://unsplash.com/photos/x8R2oSWZRSE) |
| `ring-road.jpg` | [Bec Brown](https://unsplash.com/photos/7RIm0GqvvkM) |
| `highlands.jpg` | [Alex Talmon](https://unsplash.com/photos/UFskvng2OMU) |
| `pass.jpg` | [Kamil Lehmann](https://unsplash.com/photos/2f5Ktwb8YXk) |

Fonts: Courier Prime and Nothing You Could Do, SIL Open Font License.
