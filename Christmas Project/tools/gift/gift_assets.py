"""Turns the generated gift-scene images into web assets (see tools/gift/README.md)."""
import sys, os
import numpy as np, cv2
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
load = lambda n: np.asarray(Image.open(f"{src}/{n}.png").convert("RGB")).astype(np.float32)

def cutout(name, max_side):
    """Removes the flat grey studio background: soft key on distance from the grey, then
    takes the grey spill back out of the edge pixels."""
    rgb = load(name)
    h, w = rgb.shape[:2]
    corners = np.concatenate([rgb[:30, :30].reshape(-1, 3), rgb[:30, -30:].reshape(-1, 3), rgb[-30:, :30].reshape(-1, 3), rgb[-30:, -30:].reshape(-1, 3)])
    bg = np.median(corners, axis=0)
    dist = np.sqrt(((rgb - bg) ** 2).sum(-1))
    alpha = np.clip((dist - 10) / 26, 0, 1)
    # Only grey connected to the border is background (keeps grey-ish shadows inside petals).
    seed = (alpha < 0.05).astype(np.uint8)
    n, labels = cv2.connectedComponents(seed, connectivity=4)
    border = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))) - {0}
    outside = np.isin(labels, list(border))
    alpha[~outside & (alpha < 0.05)] = 1
    alpha = cv2.GaussianBlur(alpha, (0, 0), 0.7)
    a = np.clip(alpha, 1e-3, 1)[..., None]
    fg = np.clip((rgb - bg * (1 - a)) / a, 0, 255)
    rgba = np.dstack([fg, alpha * 255]).astype(np.uint8)
    ys, xs = np.where(alpha > 0.02)
    pad = 6
    rgba = rgba[max(0, ys.min() - pad): ys.max() + pad, max(0, xs.min() - pad): xs.max() + pad]
    im = Image.fromarray(rgba, "RGBA")
    im.thumbnail((max_side, max_side), Image.LANCZOS)
    im.save(f"{out}/{name}.webp", quality=90, method=6)
    print(name, im.size)

cutout("bouquet", 1100)
cutout("bow", 900)

# Box side: the generated side's paper (its ribbon was too narrow) with the lid's own ribbon,
# so paper and ribbon match where they meet at the edges. 2:1, the box is half as tall as wide.
lid = load("lid")
side = load("side")
x0, x1 = 1012, 1164  # side's ribbon plus margin: refill with paper from beside it
patch = side[:, x0 - 260: x1 - 260].copy()
ramp = np.clip(np.minimum(np.arange(x1 - x0), np.arange(x1 - x0)[::-1]) / 12, 0, 1)[None, :, None]
side[:, x0:x1] = side[:, x0:x1] * (1 - ramp) + patch * ramp
paper_lid = lid[60:480, 60:480].reshape(-1, 3).mean(0)
paper_side = side[50:670, 100:900].reshape(-1, 3).mean(0)
side *= paper_lid / paper_side
cx = side.shape[1] // 2
face = side[:, cx - 724: cx + 724]
face = cv2.resize(face, (1254, 627), interpolation=cv2.INTER_AREA)
ribbon = lid[0:540, 546:710]
ribbon = cv2.resize(ribbon, (164, 627), interpolation=cv2.INTER_CUBIC)
fx = 627 - 82
edge = np.clip(np.minimum(np.arange(164), np.arange(164)[::-1]) / 2.5, 0, 1)[None, :, None]
face[:, fx: fx + 164] = face[:, fx: fx + 164] * (1 - edge) + ribbon * edge
Image.fromarray(np.clip(face, 0, 255).astype(np.uint8)).save(f"{out}/side.jpg", quality=88, optimize=True)

for name, size in (("lid", 1254), ("inside", 1254), ("book", 1100)):
    im = Image.open(f"{src}/{name}.png").convert("RGB")
    im.thumbnail((size, size), Image.LANCZOS)
    im.save(f"{out}/{name}.jpg", quality=88, optimize=True)
print("done")
