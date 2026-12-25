# Gift scene images

Generated images (room, bouquet, photo book cover, lid top, bow, box side, box inside) →
`public/assets/gift/`. Python with `opencv-python`, `numpy`, `Pillow`.

1. Put the generated PNGs in one folder as `room.png bouquet.png book.png lid.png bow.png
   side.png inside.png`.
2. `python3 -I gift_assets.py <that folder> <out>`: cuts the bouquet and bow out of their flat
   grey backgrounds (WebP with alpha), rebuilds the box side from the generated side's paper
   with the lid's own ribbon (so the ribbon is the same width round the corner), and
   re-encodes the rest as JPEG.
3. Room: Real-ESRGAN `realesr-animevideov3 -s 2` (see tools/booth/README.md for the binary),
   Lanczos to 2880 wide, JPEG q84 → `room.jpg`.
