import gsap from "gsap";
import { createPullMenu } from "./pull-menu.js";

// Mounted before the intro timeline is built: the intro drops the tab in at the end.
createPullMenu({
  label: "PULL ME",
  items: [
    { label: "ABOUT", href: "#about" },
    { label: "OUR FAMILY", href: "#family" },
    { label: "NEWS", href: "#news" },
    { label: "CONTACT", href: "#contact" },
  ],
});

function splitLetters(element) {
  const letters = [...element.textContent.trim()];
  element.textContent = "";
  element.style.setProperty("--letters", letters.length);
  return letters.map((letter, index) => {
    const mask = document.createElement("span");
    const char = document.createElement("span");
    mask.className = "mask";
    char.className = "char";
    char.textContent = letter === " " ? "\u00a0" : letter;
    mask.style.setProperty("--i", index);
    mask.append(char);
    element.append(mask);
    return char;
  });
}

const headline = document.querySelector(".headline");
const titleChars = gsap.utils.toArray(".kicker .half, .headline .line").flatMap(splitLetters);
const cornerChars = gsap.utils.toArray(".corner-note .line").flatMap(splitLetters);
const headlineChars = titleChars.filter((char) => char.closest(".headline"));

const stickerBox = document.querySelector(".sticker-box");
const sticker = document.querySelector(".sticker");
const stripCount = 64;
const strips = [];

for (let index = 0; index < stripCount; index++) {
  const strip = document.createElement("div");
  strip.className = "strip";
  strip.style.setProperty("--i", index);
  strip.innerHTML = '<div class="ink"></div><div class="shine"></div><div class="back"></div>';
  sticker.append(strip);
  strips.push(strip);
}

const pose = { alpha: 0, scale: 0.62, tilt: -78, rise: 0.064, bend: 1.85, fold: 1, wave: 0.35, phase: 0, shine: 0 };

function drawSticker() {
  const width = stickerBox.offsetWidth;
  const stripWidth = width / stripCount;
  const angles = [];
  const centers = [];
  let x = 0;
  let z = 0;

  for (let index = 0; index < stripCount; index++) {
    const along = (index + 0.5) / stripCount;
    const crease = gsap.utils.clamp(0, 1, (along - 0.22) / 0.18);
    const angle = pose.bend * (along - 0.5) + pose.fold * crease * crease * (3 - 2 * crease) + pose.wave * Math.sin(2 * Math.PI * (1.95 * along - pose.phase));
    angles.push(angle);
    centers.push({ x: x + Math.cos(angle) * stripWidth / 2, z: z + Math.sin(angle) * stripWidth / 2 });
    x += Math.cos(angle) * stripWidth;
    z += Math.sin(angle) * stripWidth;
  }

  const shiftX = (width - x) / 2;
  const middleZ = centers[stripCount / 2].z;
  const stickerTransform = `translateY(${pose.rise * width}px) rotateX(${pose.tilt}deg) scale3d(${pose.scale}, ${pose.scale}, ${pose.alpha < 1 ? 0.001 : 1})`;
  strips.forEach((strip, index) => {
    const facing = Math.cos(angles[index]);
    const moveX = centers[index].x + shiftX - width / 2;
    strip.style.transform = `${stickerTransform} translate3d(${moveX}px, 0, ${centers[index].z - middleZ}px) rotateY(${-angles[index]}rad) translateX(${width / 2 - (index + 0.5) * stripWidth}px)`;
    strip.style.setProperty("--light", Math.max(0.2, facing < 0 ? -facing : 1 - 0.48 * (1 - facing)));
    strip.classList.toggle("flipped", facing < 0);
  });

  [...strips.keys()].sort((a, b) => centers[a].z - centers[b].z).forEach((index, order) => (strips[index].style.zIndex = order));
  sticker.style.opacity = pose.alpha;
  sticker.style.setProperty("--shine", pose.shine);
}

const intro = gsap.timeline({ paused: true });

intro
  .call(() => gsap.ticker.add(drawSticker), null, 1)
  .to(pose, { alpha: 1, duration: 0.26, ease: "none" }, 1)
  .to(pose, { scale: 1, duration: 0.92, ease: "back.out(2.8)" }, 1)
  .to(pose, { tilt: 0, duration: 0.92, ease: "back.out(2.24)" }, 1)
  .to(pose, { rise: 0, duration: 0.92, ease: "power3.out" }, 1)
  .to(pose, { phase: 0.6, duration: 2, ease: "none" }, 1)
  .to(pose, { shine: 1, duration: 1.06, ease: "power1.inOut" }, 1)
  .to(pose, { fold: 0, duration: 0.74, ease: "sine.inOut" }, 1.24)
  .to(pose, { bend: -1.33, duration: 0.74, ease: "sine.inOut" }, 1.24)
  .to(pose, { wave: 0, duration: 2, ease: "elastic.out(1, 0.42)" }, 1.24)
  .to(pose, { bend: 0, duration: 0.4, ease: "sine.inOut" }, 1.98)
  .call(() => gsap.ticker.remove(drawSticker), null, 3.24);

const sweepDelays = [0, 0.099, 0.17, 0.285, 0.373, 0.434, 0.539];

gsap.utils.toArray(".panel").forEach((panel, index) => {
  intro.to(panel, { yPercent: -100, duration: 1.05 + index * 0.019, ease: "power3.inOut" }, 4.37 + sweepDelays[index]);
});

intro
  .from(".tape", { y: "13vw", scale: 0.82, duration: 1.3, ease: "back.out(1.5)" }, 5.29)
  .from(gsap.utils.shuffle([...titleChars]), { yPercent: 130, duration: 0.6, stagger: 0.025, ease: "power3.out" }, 5.85)
  .from(".hero-logo", { yPercent: -170, duration: 0.85, ease: "back.out(1.6)" }, 6)
  .set(".preloader", { display: "none" }, 6.07)
  .from(".dots", { clipPath: "inset(0% 0% 100% 0%)", duration: 0.5, ease: "power2.out" }, 6.1)
  .from(gsap.utils.shuffle([...cornerChars]), { yPercent: 130, duration: 0.6, stagger: 0.012, ease: "power3.out" }, 6.22)
  .from(".pull-tab", { yPercent: -115, duration: 0.75, ease: "back.out(1.9)" }, 6.25)
  .call(() => headline.classList.add("pokeable"));

let pointer = null;
let waiting = false;

function poke() {
  waiting = false;
  if (!pointer || !headline.classList.contains("pokeable")) return;
  const fontSize = parseFloat(getComputedStyle(headline).fontSize);
  const reach = fontSize * 0.8;

  headlineChars.forEach((char) => {
    const box = char.parentElement.getBoundingClientRect();
    const centerX = box.left + box.width / 2;
    const centerY = box.top + box.height / 2;
    const closeness = gsap.utils.clamp(0, 1, 1 - Math.hypot(pointer.x - centerX, pointer.y - centerY) / reach);
    const pull = closeness * closeness * (3 - 2 * closeness);
    const side = gsap.utils.clamp(-1, 1, (pointer.x - centerX) / (reach * 0.5));
    gsap.to(char, { y: -0.08 * fontSize * pull, rotation: -11 * pull * side, scale: 1 + 0.08 * pull, transformOrigin: "50% 100%", duration: 0.45, ease: "power3.out", overwrite: "auto" });
  });
}

headline.addEventListener("pointermove", (event) => {
  pointer = { x: event.clientX, y: event.clientY };
  if (!waiting) {
    waiting = true;
    requestAnimationFrame(poke);
  }
});

headline.addEventListener("pointerleave", () => {
  pointer = null;
  gsap.to(headlineChars, { y: 0, rotation: 0, scale: 1, duration: 0.9, ease: "elastic.out(1, 0.45)", stagger: { each: 0.014, from: "center" }, overwrite: "auto" });
});

window.addEventListener("load", () => document.fonts.ready.then(() => intro.play()));
  
