import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

gsap.registerPlugin(SplitText);

const lenis = new Lenis();
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

const splitHeadingChars = () => {
  const headings = document.querySelectorAll(".hero-header h1");
  const chars = [];

  headings.forEach((heading) => {
    const split = SplitText.create(heading, {
      type: "chars",
      charsClass: "char",
    });
    chars.push(...split.chars);
  });

  gsap.set(chars, { position: "relative", yPercent: 125 });
  return chars;
};

const splitContentLines = () => {
  const elements = document.querySelectorAll(
    ".hero-nav a, .hero-text p, .hero-bottom > *",
  );
  const lines = [];

  elements.forEach((element) => {
    const split = SplitText.create(element, {
      type: "lines",
      mask: "lines",
      linesClass: "line",
    });
    lines.push(...split.lines);
  });

  gsap.set(lines, { yPercent: 100 });
  return lines;
};

const heroTime = document.querySelector(".hero-time");
const updateHeroTime = () => {
  heroTime.textContent = new Date().toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
};
updateHeroTime();
setInterval(updateHeroTime, 30000);


// Dark → dense. No spaces, so every hand cell gets a visible glyph.
const ASCII_CHARS = ".:-=+xX#0369";
const FONT_SIZE = 18;
const CELL_SIZE = 20;
const ASCII_COLUMNS = 80;
const DPR = 2;

const HOVER_COLOR = "#ff6a00";
const HOVER_CHAR_COLOR = "#0f0f0f";

// The photo under the ASCII, with its white background keyed out.
const PHOTO_OPACITY = 0.9;
const PHOTO_FILTER = "brightness(0.85) saturate(0.9)";
const KEY_THRESHOLD = 0.03; // how far from white a pixel must be to count as hand
const KEY_SOFTNESS = 0.12; // fade width for the keyed edge
const CELL_MASK_THRESHOLD = 0.35;
// Enclosed pure-white areas bigger than this (fraction of the image) are gaps
// between fingers, not highlights, so they get keyed out too.
const MIN_HOLE_AREA = 0.001;
const EDGE_TRIM = 2; // px; hides the grey border line baked into the screenshots

const HOVER_RADIUS = 8;
const CLUSTER_SIZE = 10;
const HIGHLIGHT_LIFETIME = 300;

const luminance = (r, g, b) => (r * 0.299 + g * 0.587 + b * 0.114) / 255;

const keyAlpha = (r, g, b) => {
  const ink = 1 - Math.max(r, g, b) / 255;
  return Math.min(1, Math.max(0, (ink - KEY_THRESHOLD) / KEY_SOFTNESS));
};

// Removes only the white that's connected to the image border, so bright
// highlights inside the hand stay solid instead of becoming holes.
const keyOutBackground = (image) => {
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  // Mirrored so the top hand reaches in from the right, the bottom from the left.
  ctx.setTransform(-1, 0, 0, 1, width, 0);
  ctx.drawImage(image, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const frame = ctx.getImageData(0, 0, width, height);
  const data = frame.data;

  const isBackground = (p) =>
    keyAlpha(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]) < 1;

  const isPureWhite = (p) =>
    keyAlpha(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]) === 0;

  const visited = new Uint8Array(width * height);
  const forEachNeighbour = (p, fn) => {
    const x = p % width;
    if (x > 0) fn(p - 1);
    if (x < width - 1) fn(p + 1);
    if (p >= width) fn(p - width);
    if (p < width * (height - 1)) fn(p + width);
  };

  const floodKey = (seeds) => {
    const stack = [];
    const push = (p) => {
      if (!visited[p] && isBackground(p)) {
        visited[p] = 1;
        stack.push(p);
      }
    };
    seeds.forEach(push);
    while (stack.length) {
      const p = stack.pop();
      const i = p * 4;
      data[i + 3] *= keyAlpha(data[i], data[i + 1], data[i + 2]);
      forEachNeighbour(p, push);
    }
  };

  const borderSeeds = [];
  for (let x = 0; x < width; x++)
    borderSeeds.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y++)
    borderSeeds.push(y * width, y * width + width - 1);
  floodKey(borderSeeds);

  const minHolePixels = MIN_HOLE_AREA * width * height;
  const measured = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p++) {
    if (visited[p] || measured[p] || !isPureWhite(p)) continue;
    const region = [p];
    measured[p] = 1;
    for (let k = 0; k < region.length; k++) {
      forEachNeighbour(region[k], (n) => {
        if (!measured[n] && !visited[n] && isPureWhite(n)) {
          measured[n] = 1;
          region.push(n);
        }
      });
    }
    if (region.length >= minHolePixels) floodKey(region);
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (
        x < EDGE_TRIM ||
        y < EDGE_TRIM ||
        x >= width - EDGE_TRIM ||
        y >= height - EDGE_TRIM
      )
        data[(y * width + x) * 4 + 3] = 0;
    }
  }

  ctx.putImageData(frame, 0, 0);
  return canvas;
};

const sampleImagePixels = (source, gridRows) => {
  const canvas = document.createElement("canvas");
  canvas.width = ASCII_COLUMNS;
  canvas.height = gridRows;

  const ctx = canvas.getContext("2d");
  ctx.drawImage(source, 0, 0, ASCII_COLUMNS, gridRows);
  return ctx.getImageData(0, 0, ASCII_COLUMNS, gridRows).data;
};

const buildCells = (image, keyed) => {
  const rows = Math.round(
    ASCII_COLUMNS / (image.naturalWidth / image.naturalHeight),
  );
  const pixels = sampleImagePixels(keyed, rows);
  const samples = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < ASCII_COLUMNS; col++) {
      const i = (row * ASCII_COLUMNS + col) * 4;
      if (pixels[i + 3] / 255 < CELL_MASK_THRESHOLD) continue;
      samples.push({
        col,
        row,
        darkness: 1 - luminance(pixels[i], pixels[i + 1], pixels[i + 2]),
      });
    }
  }

  // Stretch tones across the hand itself so pale skin still gets a range of glyphs.
  let min = Infinity;
  let max = -Infinity;
  for (const s of samples) {
    min = Math.min(min, s.darkness);
    max = Math.max(max, s.darkness);
  }
  const range = max - min || 1;

  const cells = new Map();
  for (const { col, row, darkness } of samples) {
    const tone = (darkness - min) / range;
    cells.set(`${col},${row}`, {
      col,
      row,
      char: ASCII_CHARS[
        Math.min(ASCII_CHARS.length - 1, Math.floor(tone * ASCII_CHARS.length))
      ],
      highlightEndTime: 0,
    });
  }

  return { rows, cells };
};

const drawPhoto = (keyed, canvas) => {
  canvas.width = keyed.width;
  canvas.height = keyed.height;
  canvas.getContext("2d").drawImage(keyed, 0, 0);
  canvas.style.opacity = PHOTO_OPACITY;
  canvas.style.filter = PHOTO_FILTER;
};

const setupHand = (image) => {
  const keyed = keyOutBackground(image);
  const { rows, cells } = buildCells(image, keyed);
  const cellList = [...cells.values()];

  const wrapper = image.closest(".hero-hand-img");
  drawPhoto(keyed, wrapper.querySelector("canvas.hand-photo"));
  const canvas = wrapper.querySelector("canvas.hand-ascii");
  canvas.width = ASCII_COLUMNS * CELL_SIZE * DPR;
  canvas.height = rows * CELL_SIZE * DPR;

  const ctx = canvas.getContext("2d");
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.font = `${FONT_SIZE}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  const metrics = ctx.measureText("X");
  const glyphHeight =
    metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
  const baselineOffset =
    CELL_SIZE / 2 + glyphHeight / 2 - metrics.actualBoundingBoxDescent;

  const canvasWidth = ASCII_COLUMNS * CELL_SIZE;
  const canvasHeight = rows * CELL_SIZE;

  const render = () => {
    const now = Date.now();
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    for (const cell of cellList) {
      const x = cell.col * CELL_SIZE;
      const y = cell.row * CELL_SIZE;
      // ASCII only shows up where the cursor has lit a cluster.
      if (cell.highlightEndTime <= now) continue;

      ctx.fillStyle = HOVER_COLOR;
      ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
      ctx.fillStyle = HOVER_CHAR_COLOR;
      ctx.fillText(cell.char, x + CELL_SIZE / 2, y + baselineOffset);
    }

    requestAnimationFrame(render);
  };

  render();

  return { canvas, cells, cellList, rows };
};

const hands = [];
document.querySelectorAll("img.ascii-hand").forEach((image) => {
  const wrapper = image.closest(".hero-hand-img");
  for (const className of ["hand-photo", "hand-ascii"]) {
    const canvas = document.createElement("canvas");
    canvas.className = className;
    wrapper.appendChild(canvas);
  }

  const start = () => hands.push(setupHand(image));
  if (image.complete && image.naturalWidth) start();
  else image.addEventListener("load", start);
});

const highlightCluster = (cells, startCell) => {
  const now = Date.now();
  startCell.highlightEndTime = now + HIGHLIGHT_LIFETIME;

  const steps = Math.floor(Math.random() * CLUSTER_SIZE) + 1;
  const litCells = [startCell];
  let current = startCell;

  for (let step = 0; step < steps; step++) {
    const neighbours = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const neighbour = cells.get(`${current.col + dx},${current.row + dy}`);
        if (neighbour && !litCells.includes(neighbour))
          neighbours.push(neighbour);
      }
    }
    if (neighbours.length === 0) break;

    const next = neighbours[Math.floor(Math.random() * neighbours.length)];
    next.highlightEndTime = now + HIGHLIGHT_LIFETIME + step * 10;
    litCells.push(next);
    current = next;
  }
};

const hoverHand = (hand, clientX, clientY) => {
  const rect = hand.canvas.getBoundingClientRect();
  const mouseCol = ((clientX - rect.left) / rect.width) * ASCII_COLUMNS;
  const mouseRow = ((clientY - rect.top) / rect.height) * hand.rows;

  let closest = null;
  let closestDist = Infinity;
  for (const cell of hand.cellList) {
    const dx = mouseCol - cell.col;
    const dy = mouseRow - cell.row;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < closestDist) {
      closestDist = dist;
      closest = cell;
    }
  }

  if (closest && closestDist <= HOVER_RADIUS) {
    highlightCluster(hand.cells, closest);
  }
};

window.addEventListener("mousemove", (event) => {
  hands.forEach((hand) => hoverHand(hand, event.clientX, event.clientY));
});

const PARALLAX_STRENGTH = 20;
const PARALLAX_EASE = 0.05;

const hero = document.querySelector(".hero");
const handWrappers = [...document.querySelectorAll(".hero-hand-img")];

const parallaxScale = 1 + (PARALLAX_STRENGTH * 2) / 200;

const pointer = { x: 0, y: 0 };
const drift = { x: 0, y: 0 };

const reveal = { left: -125, right: 125 };

const setPointerTarget = (clientX, clientY) => {
  const rect = hero.getBoundingClientRect();
  pointer.x =
    ((clientX - rect.left) / rect.width - 0.5) * PARALLAX_STRENGTH * 2;
  pointer.y =
    ((clientY - rect.top) / rect.height - 0.5) * PARALLAX_STRENGTH * 2;
};

const renderParallax = () => {
  drift.x += (pointer.x - drift.x) * PARALLAX_EASE;
  drift.y += (pointer.y - drift.y) * PARALLAX_EASE;

  handWrappers.forEach((wrapper, i) => {
    const direction = i === 0 ? -1 : 1;
    const revealX = i === 0 ? reveal.right : reveal.left;
    const x = drift.x * direction;
    const y = -drift.y;
    wrapper.style.transform = `translate(calc(${x}px + ${revealX}%), ${y}px) scale(${parallaxScale})`;
  });

  requestAnimationFrame(renderParallax);
};

renderParallax();

window.addEventListener("mousemove", (event) => {
  setPointerTarget(event.clientX, event.clientY);
});

const charStagger = { each: 0.04, from: "center" };

const animateIn = (headingChars, contentLines) => {
  gsap.to(reveal, {
    left: 0,
    right: 0,
    duration: 1.4,
    ease: "power3.out",
  });
  gsap.to(headingChars, {
    yPercent: 0,
    duration: 1,
    delay: 0.2,
    ease: "power3.out",
    stagger: charStagger,
  });
  gsap.to(contentLines, {
    yPercent: 0,
    duration: 1,
    delay: 0.4,
    ease: "power3.out",
    stagger: 0.08,
  });
};

// Split after webfonts load so line breaks match the final typeface.
document.fonts.ready.then(() => {
  const headingChars = splitHeadingChars();
  const contentLines = splitContentLines();
  hero.classList.remove("is-loading");
  animateIn(headingChars, contentLines);
});
