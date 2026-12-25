"""Steadies a finished frame set for slow scrubbing.

  python3 -I stabilize.py <frames_in> <frames_out> [jpeg_quality]

1. Motion-compensated temporal denoise: each frame is averaged with its neighbours
   (+-1, +-2) warped onto it by optical flow. Pixels where a warped neighbour disagrees
   (occlusion, a hand passing, the flash) keep the frame's own value. This removes the
   compression shimmer that reads as jitter when the scroll is slow and the shot is still.
2. Gentle sharpening only where the clip's own motion blur made a frame softer than
   its surroundings, so a scroll that stops there does not land on a blurry frame.
"""
import glob
import os
import sys

import cv2
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
quality = int(sys.argv[3]) if len(sys.argv) > 3 else 86
os.makedirs(dst, exist_ok=True)
paths = sorted(glob.glob(os.path.join(src, "*.jpg")))
frames = [cv2.imread(p) for p in paths]
n = len(frames)
h, w = frames[0].shape[:2]

FLOW_WIDTH = 960  # flow is computed at this width and scaled up
NEIGHBOURS = {-2: 0.5, -1: 1.0, 1: 1.0, 2: 0.5}
CENTRE_WEIGHT = 2.0
AGREE_SIGMA = 7.0  # 8-bit levels; noise passes, misalignment does not

scale = FLOW_WIDTH / w
small = [cv2.cvtColor(cv2.resize(f, (FLOW_WIDTH, round(h * scale)), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for f in frames]
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))


def warp_onto(i, j):
    flow = dis.calc(small[i], small[j], None)
    flow = cv2.resize(flow, (w, h), interpolation=cv2.INTER_LINEAR) / scale
    return cv2.remap(frames[j], gx + flow[..., 0], gy + flow[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


def laplacian_var(img):
    g = cv2.cvtColor(cv2.resize(img, (640, 360), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    return float(cv2.Laplacian(g, cv2.CV_64F).var())


denoised = []
for i in range(n):
    centre = frames[i].astype(np.float32)
    acc = centre * CENTRE_WEIGHT
    total = np.full((h, w, 1), CENTRE_WEIGHT, np.float32)
    for offset, weight in NEIGHBOURS.items():
        j = i + offset
        if not 0 <= j < n:
            continue
        warped = warp_onto(i, j).astype(np.float32)
        diff = cv2.GaussianBlur(np.abs(warped - centre).mean(axis=2), (0, 0), 2.0)
        agree = (np.exp(-((diff / AGREE_SIGMA) ** 2)) * weight)[..., None]
        acc += warped * agree
        total += agree
    denoised.append(np.clip(acc / total, 0, 255).astype(np.uint8))
    if i % 40 == 0:
        print("denoised", i, flush=True)

# Sharpen frames softer than their neighbourhood (motion blur in the clip itself).
sharp = np.array([laplacian_var(f) for f in denoised])
pad = np.pad(sharp, 12, mode="edge")
local_high = np.array([np.percentile(pad[i : i + 25], 80) for i in range(n)])
reference = np.median(sharp)
for i, frame in enumerate(denoised):
    goal = min(local_high[i], reference)
    amount = float(np.clip((goal / sharp[i] - 1) * 1.6, 0, 0.6))
    if amount > 0.02:
        blur = cv2.GaussianBlur(frame, (0, 0), 1.2)
        frame = cv2.addWeighted(frame, 1 + amount, blur, -amount, 0)
    cv2.imwrite(os.path.join(dst, os.path.basename(paths[i])), frame, [cv2.IMWRITE_JPEG_QUALITY, quality, cv2.IMWRITE_JPEG_OPTIMIZE, 1])
print("done", n)
