"""Second pass after temporal_fill.py: steady the patch and fix the frames it got wrong.

1. For each frame keep whichever of two fills (e.g. a loose and a strict temporal_fill run)
   leaves the least visible edge around the watermark.
2. Median the patch with its aligned neighbours (±2 frames), removing one-frame specks.
3. Any frame whose patch edge is still visible (score > 1.4), and every frame from
   --smooth-from on (e.g. the camera flash, where the light changes too fast to borrow from
   other frames), gets a soft inpaint instead: the backgrounds here are out of focus, so a
   smooth fill with borrowed grain reads as natural.

usage: finish_fill.py <work dir: raw/ wm_mask.png> <fill A dir> <fill B dir> <out dir> <x0,x1,y0,y1> [--smooth-from N]
"""
import shutil
import sys
import numpy as np
import cv2

B, fill_a, fill_b, out_dir = sys.argv[1:5]
X0, X1, Y0, Y1 = (int(v) for v in sys.argv[5].split(','))
smooth_from = int(sys.argv[sys.argv.index('--smooth-from') + 1]) if '--smooth-from' in sys.argv else None
W, H = X1 - X0, Y1 - Y0

mask_full = cv2.imread(f'{B}/wm_mask.png', 0)
mu = (mask_full > 0).astype(np.uint8)
band = (cv2.dilate(mu, np.ones((5, 5))) > 0) & ~(cv2.erode(mu, np.ones((5, 5))) > 0)
inner = cv2.erode(mu, np.ones((5, 5))) > 0
outer = (cv2.dilate(mu, np.ones((25, 25))) > 0) & ~(cv2.dilate(mu, np.ones((9, 9))) > 0)


def score(im):
    """How visible the patch is: edge strength on its outline vs the scene's own texture, plus tone mismatch."""
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
    gm = np.hypot(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1))
    return gm[band].mean() / (gm[outer].mean() + 1) + 0.5 * abs(g[inner].mean() - g[outer].mean()) / (g[outer].std() + 2)


soft_mask = cv2.dilate(mask_full, np.ones((9, 9)))
soft_alpha = np.clip(cv2.GaussianBlur((soft_mask > 0).astype(np.float32), (0, 0), 2.0) * 1.3, 0, 1)[..., None]


def smooth_fix(raw):
    inp = cv2.inpaint(raw, soft_mask, 14, cv2.INPAINT_NS)
    soft = cv2.GaussianBlur(inp, (0, 0), 3.0).astype(np.float32)
    # Grain from 80px above (clear of the watermark) so the patch isn't smoother than the frame.
    grain = np.roll(raw.astype(np.float32) - cv2.GaussianBlur(raw, (0, 0), 1.0).astype(np.float32), 80, axis=0)
    out = raw.astype(np.float32) * (1 - soft_alpha) + soft * soft_alpha + grain * soft_alpha * 0.8
    return np.clip(out, 0, 255).astype(np.uint8)


count = 0
while True:
    try:
        open(f'{B}/raw/{count:04d}.png', 'rb').close()
        count += 1
    except FileNotFoundError:
        break

# 1. Best of the two fills.
F = {}
for i in range(count):
    a, b = cv2.imread(f'{fill_a}/{i:04d}.png'), cv2.imread(f'{fill_b}/{i:04d}.png')
    F[i] = b if score(b) <= score(a) else a

# 2. Median with aligned neighbours.
m = (mask_full > 0)[Y0:Y1, X0:X1]
valid = ((1 - cv2.dilate(m.astype(np.uint8), np.ones((7, 7)))) * 255).astype(np.uint8)
G = {i: cv2.GaussianBlur(cv2.cvtColor(F[i][Y0:Y1, X0:X1], cv2.COLOR_BGR2GRAY), (3, 3), 0).astype(np.float32) / 255 for i in F}
alpha = np.clip(cv2.GaussianBlur(cv2.dilate(m.astype(np.uint8), np.ones((3, 3))).astype(np.float32), (0, 0), 1.5) * 1.3, 0, 1)[..., None]
done = {}
for i in range(count):
    stack = [F[i][Y0:Y1, X0:X1].astype(np.float32)]
    for d in (-2, -1, 1, 2):
        j = i + d
        if not 0 <= j < count:
            continue
        w = np.eye(2, 3, dtype=np.float32)
        try:
            cc, w = cv2.findTransformECC(G[i], G[j], w, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), valid, 5)
        except cv2.error:
            continue
        if cc < 0.9:
            continue
        stack.append(cv2.warpAffine(F[j][Y0:Y1, X0:X1], w, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP).astype(np.float32))
    out = F[i].copy()
    region = out[Y0:Y1, X0:X1].astype(np.float32)
    out[Y0:Y1, X0:X1] = np.clip(region * (1 - alpha) + np.median(np.stack(stack), 0) * alpha, 0, 255).astype(np.uint8)
    done[i] = out

# 3. Soft inpaint where the patch still shows, and for the flash.
fixed = []
for i in range(count):
    raw = cv2.imread(f'{B}/raw/{i:04d}.png')
    if smooth_from is not None and i >= smooth_from:
        done[i] = smooth_fix(raw)
        continue
    s = score(done[i])
    if s > 1.4:
        alt = smooth_fix(raw)
        if score(alt) < s:
            done[i] = alt
            fixed.append(i)
for i in range(count):
    cv2.imwrite(f'{out_dir}/{i:04d}.png', done[i])
print('soft-inpainted:', fixed)
