# Photo box

A Christmas present on a table, in real 3D: a red cloth box tied with ribbon, a tag on a string,
a candle burning beside it. Inside is a handwritten card and photo-booth strips. It is the box
that the photos from the photo booth end up in, sent from one friend to another.

```
npm install
npm run dev
```

- Click the present, or "Open the present". The lid comes off and the card and strips are laid out.
- Drag the card or a strip to move it. Drop it over the box to put it back in.
- Click one to pick it up, click it again to turn it over, click the table to put it down.
- Arrow keys go through them. Escape puts one down, then closes the box.

## Make it yours

Everything that goes in the present is in `src/data/christmas.ts`:

```ts
export const present = {
  to: "Alex",
  from: "Sam",
  message: "It's been far too long since we were in the same room...",
  stamp: "Christmas 2026",            // printed under the pictures
  strips: [
    {
      id: "first",
      note: "the one where you laughed first",   // handwritten on the back
      alt: "What the four pictures show",
      tone: "color",                              // leave out for black and white
      frames: ["/booth/01.jpg", "/booth/02.jpg", "/booth/03.jpg", "/booth/04.jpg"],
    },
  ],
};
```

Put the pictures in `public/booth`. Each strip has four frames, top to bottom, each about 4:3
landscape; anything else is cropped to fit. A frame can also be `{ src, x, y, zoom }` to choose
what stays in the crop (`x` and `y` from 0 to 1). Four strips are laid out on the table and
any more stay in the box.

The pictures in `public/booth` now are placeholders. Replace them with your own.

## How it is put together

| File in `src/components/photo-box` | What it does |
| --- | --- |
| `PhotoBox.tsx` | React component: buttons, captions, keyboard, fallback without WebGL |
| `scene/PhotoBoxScene.ts` | Movement, picking, dragging, camera and the render loop |
| `scene/layout.ts` | Where everything lies, for wide and tall screens |
| `scene/lighting.ts` | The lamp, the room and the candle light |
| `scene/accumulator.ts` | Averages still frames, which gives the soft shadows |
| `scene/box.ts`, `ribbon.ts`, `sweep.ts` | The box, the ribbon, bow and tag |
| `scene/print.ts`, `artwork.ts` | The bending strips and card, and what is printed and written on them |
| `scene/candle.ts` | The candlestick and its flame |

Rendering stops once the picture has settled. During movement the resolution drops if the machine
cannot keep up.

## Credits

From [Poly Haven](https://polyhaven.com), CC0: Wood Table Worn (Dimitrios Savva, Rico Cilliers),
Book Pattern (Rob Tuytel) and Wooden Candlestick (Josh Dean). The candlestick was simplified and
compressed for the web.

Placeholder photographs from [Unsplash](https://unsplash.com/license), under the Unsplash licence:
London Scout ([1](https://unsplash.com/photos/4-gFGb12hFA), [2](https://unsplash.com/photos/mE9DC6I1_8I)),
[Charlie Foster](https://unsplash.com/photos/A88emaZe7d8), [Scott Webb](https://unsplash.com/photos/uAgLGG1WBd4),
[Alexander Shustov](https://unsplash.com/photos/AHBiSKaENwc), [Lechon Kirb](https://unsplash.com/photos/yvx7LSZSzeo),
[Cayton Heath](https://unsplash.com/photos/D8LcRLwZyPs), [Roksolana Zasiadko](https://unsplash.com/photos/LyeduBb2Auk),
[Matthew Wiebe](https://unsplash.com/photos/tBtuxtLvAZs) and [Maciej Serafinowicz](https://unsplash.com/photos/BC49M6wl--8).

Fonts: Courier Prime and Nothing You Could Do, SIL Open Font License.
