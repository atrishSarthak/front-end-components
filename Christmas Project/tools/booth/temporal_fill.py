"""Remove a fixed watermark from video frames using the other frames of the clip.

The camera moves, so what the watermark hides in one frame is visible in others. For
each frame: chain frame-to-frame affine alignments (ECC, watermark masked out) to every
other frame, take each masked pixel from the frames where it was uncovered (weighted to
nearer, better-aligned frames), inpaint whatever no frame saw, then Poisson-blend the
patch into the frame so tone and colour match at the seam.

usage: temporal_fill.py <dir with raw/ and wm_mask.png> <comma frame list> <out dir> <x0,x1,y0,y1>
"""
import os
import sys
import numpy as np
import cv2

B, frames, out_dir = sys.argv[1], [int(x) for x in sys.argv[2].split(',')], sys.argv[3]
X0, X1, Y0, Y1 = (int(v) for v in sys.argv[4].split(','))
CC_MIN = float(os.environ.get('CC_MIN', '0.85'))
W, H = X1 - X0, Y1 - Y0

count = 0
while True:
    try:
        open(f'{B}/raw/{count:04d}.png', 'rb').close()
        count += 1
    except FileNotFoundError:
        break
raw = {i: cv2.imread(f'{B}/raw/{i:04d}.png') for i in range(count)}

m = (cv2.imread(f'{B}/wm_mask.png', 0) > 0)[Y0:Y1, X0:X1]
mbig = cv2.dilate(m.astype(np.uint8), np.ones((7, 7)))
m1 = cv2.dilate(m.astype(np.uint8), np.ones((3, 3)))
valid = ((1 - mbig) * 255).astype(np.uint8)
# A band just around the sparkle: a source frame must agree with this frame here, so frames
# where something (an arm, a sleeve) was passing the spot are not used.
ring = (cv2.dilate(m.astype(np.uint8), np.ones((17, 17))) > 0) & ~(mbig > 0)
RING_TOL = float(os.environ.get('RING_TOL', '7'))
gray = lambda im: cv2.GaussianBlur(cv2.cvtColor(im[Y0:Y1, X0:X1], cv2.COLOR_BGR2GRAY), (3, 3), 0).astype(np.float32) / 255
G = {i: gray(raw[i]) for i in range(count)}


def ecc(src, dst, init=None):
    """Affine warp (inverse-map style) taking region coords in dst to coords in src."""
    w = np.eye(2, 3, dtype=np.float32) if init is None else init.copy()
    try:
        cc, w = cv2.findTransformECC(G[dst], G[src], w, cv2.MOTION_AFFINE,
                                     (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-6), valid, 5)
        return w, cc
    except cv2.error:
        return None, 0


def compose(a, b):
    return (np.vstack([a, [0, 0, 1]]) @ np.vstack([b, [0, 0, 1]]))[:2].astype(np.float32)


# step[j] maps coords in frame j to coords in frame j+1.
step = {j: ecc(j + 1, j)[0] for j in range(count - 1)}


def chain(i, j):
    T = np.eye(2, 3, dtype=np.float32)
    k, d = i, (1 if j > i else -1)
    while k != j:
        s = step[k] if d == 1 else (cv2.invertAffineTransform(step[k - 1]) if step[k - 1] is not None else None)
        if s is None:
            return None
        T = compose(T, s)
        k += d
    return T


report = []
for i in frames:
    region = raw[i][Y0:Y1, X0:X1].astype(np.float32)
    total = np.zeros_like(region)
    weight = np.zeros(m.shape, np.float32)
    used = 0
    for j in range(count):
        if abs(j - i) < 6:
            continue
        T = chain(i, j)
        if T is None:
            continue
        hole_j = cv2.warpAffine(m1, T, (W, H), flags=cv2.INTER_NEAREST | cv2.WARP_INVERSE_MAP).astype(bool)
        if (m & ~hole_j).sum() < 20:
            continue
        refined, cc = ecc(j, i, T)
        if refined is None or cc < CC_MIN:
            continue
        hole_j = cv2.warpAffine(m1, refined, (W, H), flags=cv2.INTER_NEAREST | cv2.WARP_INVERSE_MAP).astype(bool)
        good = (m & ~hole_j).astype(np.float32)
        patch = cv2.warpAffine(raw[j][Y0:Y1, X0:X1], refined, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP).astype(np.float32)
        ring_err = np.abs(patch[ring] - region[ring]).mean()
        if ring_err > 2.5 * RING_TOL:
            continue
        wgt = good * (cc ** 8) * np.exp(-abs(j - i) / 20) * np.exp(-((ring_err / RING_TOL) ** 2))
        total += patch * wgt[..., None]
        weight += wgt
        used += 1
    have = weight > 0
    fill = np.where(have[..., None], total / np.maximum(weight, 1e-6)[..., None], region)
    out_r = np.clip(np.where(m[..., None], fill, region), 0, 255).astype(np.uint8)
    holes = m & ~have
    if holes.any():
        out_r = cv2.inpaint(out_r, holes.astype(np.uint8) * 255, 3, cv2.INPAINT_TELEA)
    clone_mask = (cv2.dilate(m.astype(np.uint8), np.ones((5, 5))) * 255).astype(np.uint8)
    ys, xs = np.nonzero(clone_mask)
    centre = (int((xs.min() + xs.max() + 1) // 2), int((ys.min() + ys.max() + 1) // 2))
    patch = np.where((clone_mask > 0)[..., None], out_r, region.astype(np.uint8))
    blended = cv2.seamlessClone(patch, region.astype(np.uint8), clone_mask, centre, cv2.NORMAL_CLONE)
    out = raw[i].copy()
    out[Y0:Y1, X0:X1] = blended
    cv2.imwrite(f'{out_dir}/{i:04d}.png', out)
    report.append(f'{i}:{used}src/{int(holes.sum())}left')
print(' '.join(report), flush=True)
