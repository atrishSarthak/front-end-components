import gsap from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

const ASCII_CHARS = " .:-=+*xX#%@0369B&";
const ASCII_COLUMNS = 75;
const ASCII_COLOR = "#ff591f";
const MIN_OPACITY = 0.1;

const asciiChars = [];
const asciiDist = [];
const asciiOpacity = [];

const buildAscii = (image) => {
  const rows = Math.round(
    ASCII_COLUMNS / (image.naturalWidth / image.naturalHeight),
  );

  const sampler = document.createElement("canvas");
  sampler.width = ASCII_COLUMNS;
  sampler.height = rows;
  const sctx = sampler.getContext("2d");
  sctx.drawImage(image, 0, 0, ASCII_COLUMNS, rows);
  const pixels = sctx.getImageData(0, 0, ASCII_COLUMNS, rows).data;

  const grid = document.createElement("div");
  grid.className = "ascii-grid";
  grid.style.gridTemplateColumns = `repeat(${ASCII_COLUMNS}, 1fr)`;
  grid.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
  grid.style.fontSize = `${120 / ASCII_COLUMNS}%`;

  const cx = (ASCII_COLUMNS - 1) / 2;
  const cy = (rows - 1) / 2;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < ASCII_COLUMNS; col++) {
      const offset = (row * ASCII_COLUMNS + col) * 4;
      const brightness =
        (pixels[offset] * 0.299 +
          pixels[offset + 1] * 0.587 +
          pixels[offset + 2] * 0.114) /
        255;

      const charIndex = Math.floor(brightness * (ASCII_CHARS.length - 1));
      const char = ASCII_CHARS[charIndex];

      const span = document.createElement("span");
      span.className = "ascii-char";
      span.textContent = brightness < 0.1 ? "" : char;
      grid.appendChild(span);

      asciiChars.push(span);

      const dx = col - cx;
      const dy = row - cy;
      asciiDist.push(Math.sqrt(dx * dx + dy * dy));

      asciiOpacity.push(
        brightness < 0.1 ? 0 : MIN_OPACITY + brightness * (1 - MIN_OPACITY),
      );
    }
  }

  image.closest(".hero-img").appendChild(grid);
};

const heroImg = document.querySelector(".hero-media .hero-img img");
const imageLoaded = (image) =>
  image.complete
    ? Promise.resolve()
    : new Promise((resolve) => {
        image.addEventListener("load", resolve, { once: true });
        image.addEventListener("error", resolve, { once: true });
      });

await imageLoaded(heroImg);
if (heroImg.naturalWidth) buildAscii(heroImg);

const ASCII_WAVE_DELAY = 0.015;
const getAsciiCharDelay = (index) => asciiDist[index] * ASCII_WAVE_DELAY;

new SplitText(".preloader-copy p", {
  type: "chars",
  charsClass: "char",
});
new SplitText(".hero-footer p", {
  type: "words",
  wordsClass: "word",
  mask: "words",
});
const heroSplit = new SplitText(".hero-copy h1", {
  type: "lines",
  linesClass: "block-line",
});

const heroLines = [];
const heroReveals = [];

heroSplit.lines.forEach((line) => {
  const wrapper = document.createElement("div");
  wrapper.className = "block-line-wrapper";
  line.parentNode.insertBefore(wrapper, line);
  wrapper.appendChild(line);

  const white = document.createElement("div");
  white.className = "block-revealer block-white";
  wrapper.appendChild(white);

  const orange = document.createElement("div");
  orange.className = "block-revealer block-orange";
  wrapper.appendChild(orange);

  heroLines.push(line);
  heroReveals.push({ orange, white });
});

const revealerBlocks = heroReveals.flatMap((reveal) => [
  reveal.orange,
  reveal.white,
]);

gsap.set(heroLines, { opacity: 0 });
gsap.set(revealerBlocks, { scaleX: 0, transformOrigin: "left center" });

const preloaderBlocks = gsap.utils.toArray(".preloader-block");
const nestedBlocks = preloaderBlocks.slice(1);

gsap.set(nestedBlocks, { rotation: -180, transformOrigin: "left center" });

const tl = gsap.timeline({ delay: 1 });

tl.to(".char", {
  opacity: 1,
  duration: 0.15,
  stagger: 0.1,
});

tl.from(
  ".preloader",
  {
    scale: 0,
    duration: 0.35,
    ease: "back.out(1.8)",
    transformOrigin: "25% center",
  },
  "<",
);

tl.to(
  nestedBlocks,
  {
    delay: 0.25,
    rotation: 0,
    duration: 0.65,
    ease: "power3.inOut",
    stagger: 0.75,
  },
  "<",
);

tl.to([".preloader-copy", ".preloader-block"], {
  opacity: 0,
  duration: 0.5,
});

tl.to(".preloader-overlay", {
  "--wipe": "90deg",
  duration: 1,
  ease: "power3.inOut",
});

tl.to(
  "nav",
  {
    y: "0",
    duration: 1,
    ease: "power3.out",
  },
  "-=0.65",
);

heroReveals.forEach((reveal, index) => {
  const line = heroLines[index];
  const position = index === 0 ? "-=0.65" : "-=0.75";

  const lineTl = gsap.timeline();

  [reveal.orange, reveal.white].forEach((block, blockIndex) => {
    const blockTl = gsap.timeline({ delay: blockIndex * 0.15 });

    blockTl.to(block, {
      scaleX: 1,
      duration: 0.5,
      ease: "power4.inOut",
    });

    blockTl.set(block, { transformOrigin: "right center" });

    blockTl.to(block, {
      scaleX: 0,
      duration: 0.5,
      ease: "power4.inOut",
    });

    lineTl.add(blockTl, 0);
  });

  lineTl.set(line, { opacity: 1 }, 0.5);

  tl.add(lineTl, position);
});

tl.to(
  ".hero-copy a.btn",
  {
    y: "0px",
    opacity: 1,
    duration: 1,
    ease: "power3.out",
  },
  "-=0.5",
);

tl.to(
  ".hero-footer p .word",
  {
    y: "0%",
    duration: 0.75,
    stagger: 0.075,
    ease: "power3.out",
  },
  "-=0.85",
);

tl.to(
  asciiChars,
  {
    opacity: (index) => asciiOpacity[index],
    duration: 0.01,
    ease: "power1.out",
    stagger: getAsciiCharDelay,
  },
  "-=2.5",
);

tl.to(
  asciiChars,
  {
    color: ASCII_COLOR,
    duration: 0.01,
    ease: "power1.out",
    stagger: getAsciiCharDelay,
  },
  "-=2",
);