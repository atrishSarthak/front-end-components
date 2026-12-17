"""Split handPhone.png into layers for the ScrollShowcase hand animation.

hand.png and handPhone.png are the same shot with and without the phone, so
stacking these over hand.png recreates handPhone.png exactly:

  public/phone.png        the phone body alone, with the edges hidden under the
                          fingers and thumb rebuilt from clean parts of the edge
  public/hand-grip.png    only what sits in front of / around the phone: the
                          fingertips and thumb over its edges, and its shadow
                          on the palm
  public/screen-mask.png  alpha mask of the screen glass, minus the camera
                          pill, used to clip the screen content

Run from the project root:  python3 scripts/build_phone_layers.py
"""

import numpy as np
from PIL import Image, ImageFilter

src = np.array(Image.open("handPhone.png").convert("RGBA")).astype(float)
H, W = src.shape[:2]
lum = src[:, :, :3].mean(2)
alpha = src[:, :, 3] / 255

# Phone body is symmetric about these (measured) mirror axes.
MIRROR_X = 821  # x' = MIRROR_X - x   (body spans x 210..611)
MIRROR_Y = 911  # y' = MIRROR_Y - y   (body spans y 47..864)
CORNER_ROWS = 200  # rows above this (and their mirrors) are corner shape
EDGE_ROW = 250  # a clean row whose left/right edge profile is used elsewhere
SCREEN_LUM = 35  # screen pixels at least this bright count as fully screen


def quadrant(x, y):
    """Map any phone pixel onto the clean top-left quadrant."""
    qx = np.where(x <= MIRROR_X / 2, x, MIRROR_X - x)
    qy = np.where(y <= MIRROR_Y / 2, y, MIRROR_Y - y)
    qy = np.where(qy >= CORNER_ROWS, EDGE_ROW, qy)
    return qx.clip(0, W - 1), qy.clip(0, H - 1)


ys, xs = np.mgrid[0:H, 0:W]
qx, qy = quadrant(xs, ys)
in_box = (xs > 195) & (xs < 627) & (ys > 35) & (ys < 876)

# Phone silhouette: the clean top-left quadrant alpha, mirrored.
phone_mask = np.where(in_box, alpha[qy, qx], 0)

# Screen: inside the bezel, screen pixels are lit and the bezel is black.
# Fill the camera pill before mirroring so it is not copied to the bottom,
# and keep well inside the metal frame.
pill = (lum < 12) & (ys > 66) & (ys < 115) & (xs > 340) & (xs < 480)
pill_rows = {}
for y in range(66, 115):
    row = np.where(pill[y])[0]
    if len(row):
        pill_rows[y] = (row.min(), row.max())
screen_q = np.clip((lum - 2) / (SCREEN_LUM - 2), 0, 1)
# (padded so its anti-aliased rim isn't mirrored either)
y0, y1 = min(pill_rows), max(pill_rows)
px0 = min(v[0] for v in pill_rows.values())
px1 = max(v[1] for v in pill_rows.values())
screen_q[y0 - 4 : y1 + 5, px0 - 4 : px1 + 5] = 1
inner = Image.fromarray((phone_mask * 255).astype(np.uint8)).filter(
    ImageFilter.MinFilter(21)
)
inner = np.array(inner) / 255
screen_mask = np.where(in_box, screen_q[qy, qx], 0) * inner
for y, (x0, x1) in pill_rows.items():
    screen_mask[y, x0 : x1 + 1] = 0

# Phone RGB: copy the source, but rebuild the frame/bezel covered by fingers
# and thumb. Screen pixels are left alone; screen content covers them.
rgb = src[:, :, :3].copy()
not_screen = screen_mask < 0.5
left_mid = (xs >= 195) & (xs <= 250) & (ys >= 300) & (ys <= MIRROR_Y - CORNER_ROWS)
left_bot = (xs >= 195) & (xs <= 300) & (ys > MIRROR_Y - CORNER_ROWS) & (ys < 876)
right_mid = (xs >= 585) & (xs <= 627) & (ys >= 300) & (ys <= MIRROR_Y - CORNER_ROWS)
left_mid &= not_screen
left_bot &= not_screen
right_mid &= not_screen
rgb[left_mid | right_mid] = src[EDGE_ROW, xs[left_mid | right_mid], :3]
rgb[left_bot] = src[MIRROR_Y - ys[left_bot], xs[left_bot], :3]

phone = np.dstack([rgb, phone_mask * 255]).clip(0, 255).astype(np.uint8)
Image.fromarray(phone, "RGBA").save("public/phone.png")

# Grip layer: everything outside the phone, plus fingers on top of it.
# Fingers are found by skin tone (the phone is neutral grey/black) in the
# areas they can reach: along the left edge and the right edge (thumb).
r, b = src[:, :, 0], src[:, :, 2]
skin = np.clip((r - b - 10) / 25, 0, 1)
reach = ((xs <= 300) | (xs >= 580)) & (ys >= 300)
finger = np.where(reach, skin, 0) * alpha
grip_alpha = alpha * (1 - phone_mask) + phone_mask * finger
grip = np.dstack([src[:, :, :3], grip_alpha * 255]).clip(0, 255).astype(np.uint8)
Image.fromarray(grip, "RGBA").save("public/hand-grip.png")

mask = np.dstack([np.zeros((H, W, 3)), screen_mask * 255]).astype(np.uint8)
Image.fromarray(mask, "RGBA").save("public/screen-mask.png")

sy, sx = np.where(screen_mask > 0.5)
print("screen box:", sx.min(), sx.max(), sy.min(), sy.max())
