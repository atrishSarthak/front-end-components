# PreLoader logo sticker

Port of [Sour Tape](https://github.com/Hank-D-Tank/sour-tape) by Hank-D-Tank, itself a rebuild of the
intro of [Sweet Tape](https://sweet-tape.com) (Awwwards Site of the Day). Moved from a single CDN file to
Vite + GSAP from npm; the animation code is unchanged.

- Preloader: seven stacked panels with a curved bottom edge sweep up one after another.
- Sticker: the logo is cut into 64 strips, laid out each frame from one GSAP-tweened `pose` object,
  so it peels, bends and waves like a real sticker.
- Hero: curved headline, letters pop out of slots, and the headline "pokes" away from the mouse.

Assets (logo, tape, paper texture) are from the original repo.

```
npm install
npm run dev
```
