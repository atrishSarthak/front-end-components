# Booth film frames

How `public/assets/booth/frames/` is made from the booth clip (no ffmpeg needed; Python with
`opencv-python`, `numpy`, `Pillow`, plus the Real-ESRGAN ncnn binary).

1. Extract every frame to `<work>/raw/0000.png …` (cv2.VideoCapture).
2. Watermark mask → `<work>/wm_mask.png`: the sparkle is the only thing that is identical in
   every frame, so the per-pixel temporal median of (frame − its 31px median blur), thresholded
   at 4, gives it; take the largest blob, dilate 3×3 twice, fill holes.
3. `python3 temporal_fill.py <work> <frames> <work>/fill <x0,x1,y0,y1>` fills the sparkle from
   the other frames of the clip (no cropping or zooming). The region is a box around the
   sparkle, e.g. `1040,1280,480,720` for a 1280×720 clip. Run 8 processes over interleaved
   frame lists; ~20 s a frame each. Frames it prints as `…/Nleft` with N > 0 found no clean
   source and were inpainted (hard-edged): rerun just those with a tighter box and
   `CC_MIN=0.75`, e.g. `1095,1225,535,665` (a big box takes in people moving past, which
   breaks the alignment).
4. `python3 finish_fill.py <work> <loose fill> <strict fill> <work>/done <x0,x1,y0,y1> --smooth-from 220`
   picks the cleaner fill per frame, medians each patch with its neighbours, and soft-inpaints
   frames whose patch still shows (and the flash frames). Then crop-check every frame.
5. Desktop set (run the binary from its own folder, or it silently writes nothing: it
   loads `models/` from the working directory): `realesrgan-ncnn-vulkan -n realesr-animevideov3 -s 2` on `done/`, then Lanczos
   to 1920×1080, JPEG q85 → `frames/1920/000.jpg …`. Phone set: the filled frames at native
   1280×720, JPEG q86 → `frames/1280/`.

6. `python3 -I stabilize.py frames/1920 <out> 85` and `… frames/1280 <out> 86`: motion-compensated
   temporal denoise (takes out the compression shimmer that shows as jitter on a slow scroll)
   and light sharpening of the frames the clip's own motion blur left soft. Copy the output
   over the set. ~4 min (1280), ~9 min (1920).
7. `python3 -I frame_stats.py frames/1280 src/scenes/booth/lib/frameStats.ts`: measures how far
   the picture moves each frame (the scroll is paced by it, so the film keeps one speed) and
   the sharp frame to settle on near each frame. Rerun whenever the frames change.

JPEG, not WebP: Chrome redraws a JPEG frame several times faster, which keeps the scrub at
full frame rate. `FRAME_COUNT` in `src/scenes/booth/lib/frames.ts` must match the frame count.
