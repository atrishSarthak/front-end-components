# Envelope + letter fold

Scroll to untie the ribbon, open the envelope, draw out the folded letter and unfold it.
Combines the `envelope-open` and `paper-letter-reveal` experiments in one React component.

```
npm install
npm run dev
```

```tsx
<EnvelopeLetter theme="light">
  <p>Your own letter text.</p>
</EnvelopeLetter>
```

## Structure

```
src/components/EnvelopeLetter/
  EnvelopeLetter.tsx   the component
  dimensions.ts        shared envelope and letter sizes
  assets.ts            textures and logo
  envelope/            paper layers and their styling
  ribbon/              the ribbon, unchanged from envelope-open
  letter/              text, fold rig, shaders and canvas
  timeline/            stage timings and the scroll sequence
```

- **Timing:** `timeline/stages.ts`. Each stage is a `[from, to]` range.
- **Letter text style and paper colour:** `letter/letter.css`.
- The letter is one sheet of three 620 x 400 panels. Text must fit within 620 x 1200.
- With reduced motion, or if the animation cannot start, the open letter is shown on its own.
- Textures load from `cdn.21st.dev`. Credits are in `assets.ts`; the Le Invite name and logo belong
  to their owner.
