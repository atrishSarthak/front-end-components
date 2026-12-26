import { ENVELOPE, LETTER } from "../dimensions";
import { createLetterOverlay } from "../letter/letterOverlay";
import { createRibbonOverlay } from "../ribbon/ribbonOverlay";
import { authoredClock, scrollClock } from "./scrollClock";
import {
  CLOCK_LENGTH, OVERALL_END, RIBBON, STAGES,
  clamp, foldEase, mix, smooth, toEnvelopeClock, toOverallClock,
} from "./stages";

type Options = {
  letterImage: HTMLCanvasElement;
  onContextLost: () => void;
  /** What scrolls the sequence: the window, or a scrolling element (the gift's letter screen). */
  scroller?: HTMLElement;
  labels: { unwrap: string; open: string };
};

/** One scroll position controls every layer, so the whole sequence is reversible. */
export function mountSequence(section: HTMLElement, { letterImage, onContextLost, scroller, labels }: Options) {
  const scrollTop = () => (scroller ? scroller.scrollTop : window.scrollY);
  const viewTop = () => (scroller ? scroller.getBoundingClientRect().top : 0);
  const target: HTMLElement | Window = scroller ?? window;
  const $ = <T extends HTMLElement>(selector: string) => section.querySelector<T>(selector)!;
  const stage = $(".li-stage");
  const layers = [...section.querySelectorAll<HTMLElement>(".li-envelope")];
  const flapLayer = $(".li-flap-layer");
  const flap = $(".li-flap");
  const shadow = $(".li-table-shadow");
  const cue = $(".li-scroll-cue");
  const skip = $(".li-skip");
  const replay = $(".li-replay");
  const play = $(".li-play");

  const letter = createLetterOverlay(stage, letterImage, onContextLost);
  let ribbon: ReturnType<typeof createRibbonOverlay> | null = null;
  try {
    ribbon = createRibbonOverlay(section);
  } catch (error) {
    console.error("Ribbon could not start", error);
  }

  let frame = 0, width = 0, height = 0, start = 0, unit = 1;

  /** Height of the packet's centre above the stage centre while the letter opens. */
  function readingPosition(scale: number, first: number, second: number, read: number) {
    const panel = LETTER.panelHeight * scale;
    const twoPanelsCentred = panel / 2;
    const letterCentred = panel;
    const footer = 90;
    const bottomVisible = Math.max(letterCentred, 2.5 * panel - height / 2 + footer);
    return mix(mix(twoPanelsCentred * first, letterCentred, second), bottomVisible, read);
  }

  function render() {
    frame = 0;
    const overall = clamp(authoredClock((scrollTop() - start) / unit), 0, OVERALL_END);
    const p = Math.max(0, toEnvelopeClock(overall));

    // Envelope and ribbon: the approved motion.
    const open = smooth(STAGES.open, p);
    const extract = smooth(STAGES.extract, p);
    const settle = smooth(STAGES.settle, p);
    const s = Math.min(0.88, width * (width < 700 ? 0.88 : 0.7) / ENVELOPE.width, height / 820);
    const openOffset = Math.max(0, 38 - (height * 0.56 - 495 * s)) * open;
    const envY = openOffset + (390 * extract + 380 * settle) * s;
    const envAngle = mix(-5, -1.5, open);
    const envTransform = `translate(-50%,-50%) translateY(${envY}px) rotate(${envAngle}deg) scale(${s})`;
    const envOpacity = 1 - settle;
    for (const el of layers) {
      el.style.transform = envTransform;
      el.style.opacity = String(envOpacity);
    }
    const ribbonProgress = smooth(RIBBON, overall);
    ribbon?.update({ width, height, scale: s, angle: envAngle, y: envY, progress: ribbonProgress });
    flap.style.transform = `rotateX(${-178 * open}deg)`;
    flapLayer.style.zIndex = open < 0.505 ? "6" : "1";
    const lift = Math.sin(Math.PI * open);
    flapLayer.style.filter = `drop-shadow(0 ${3 + 7 * lift}px ${2 + 6 * lift}px #716245${open < 0.6 ? "25" : "08"})`;
    shadow.style.transform = `translate(-50%,-50%) translateY(${envY + 20 * s}px) rotate(${envAngle}deg) scale(${s})`;
    shadow.style.opacity = String(envOpacity * (1 - 0.35 * extract));

    // Letter: leaves the envelope as before, stays landscape, then unfolds.
    const first = foldEase(STAGES.firstFold, p);
    const second = foldEase(STAGES.secondFold, p);
    const read = smooth(STAGES.read, p);
    // Inside the envelope the letter sits near the top, 20px below the mouth.
    const seat = (ENVELOPE.height / 2 - 20 - LETTER.panelHeight / 2) * s * (1 - settle);
    const raised = -145 * s * extract;
    // Same size as in the envelope; narrow screens ease to full width so it stays readable.
    const readingScale = width < 700 ? Math.max(s, Math.min(0.88, (width - 32) / LETTER.width)) : s;
    const scale = mix(s, readingScale, settle);
    letter.render({
      width,
      height,
      visible: open > 0,
      x: mix(-Math.sin(envAngle * Math.PI / 180) * raised, 0, settle),
      y: mix(-height * 0.06 - openOffset - raised, 0, settle) + seat + readingPosition(scale, first, second, read),
      angle: mix(envAngle, 0, settle),
      scale,
      first,
      second,
      zIndex: extract > 0.85 ? 7 : 2,
    });

    cue.style.opacity = String(1 - smooth([0.08, 0.23], p));
    if (cue.firstChild) cue.firstChild.textContent = overall < RIBBON[1] ? labels.unwrap : labels.open;
    const skipOpacity = 1 - smooth([STAGES.firstFold[1] - 0.08, STAGES.firstFold[1]], p);
    skip.style.opacity = String(skipOpacity);
    skip.style.visibility = skipOpacity ? "" : "hidden";
    play.style.opacity = String(playing ? 0 : skipOpacity);
    play.style.visibility = skipOpacity && !playing ? "" : "hidden";
    section.dataset.complete = String(p >= STAGES.read[1]);
    section.dataset.stageProgress = overall.toFixed(4);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function measure() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    start = section.getBoundingClientRect().top - viewTop() + scrollTop();
    unit = Math.max(1, (section.offsetHeight - height) / CLOCK_LENGTH);
    schedule();
  }
  function goTo(overall: number) {
    target.scrollTo({ top: start + unit * scrollClock(overall), behavior: "smooth" });
  }
  const onSkip = () => goTo(toOverallClock(STAGES.secondFold[1] + 0.01));

  // "Open the letter": the scroll glides on its own from wherever it is to the unfolded letter,
  // slowly (as a slow scroll would play it: untie, open, take the letter out, unfold). A wheel,
  // a touch or a key stops it where it is.
  let playing = 0;
  const PLAY_MS = 8500;
  const stopPlay = () => {
    if (!playing) return;
    cancelAnimationFrame(playing);
    playing = 0;
    schedule();
  };
  const onPlay = () => {
    stopPlay();
    const from = scrollTop();
    const to = start + unit * scrollClock(toOverallClock(STAGES.secondFold[1] + 0.01));
    if (to <= from + 1) return;
    const duration = PLAY_MS * Math.min(1, (to - from) / Math.max(1, to - start));
    const began = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      target.scrollTo({ top: from + (to - from) * eased, behavior: "instant" as ScrollBehavior });
      playing = t < 1 ? requestAnimationFrame(step) : 0;
      if (!playing) schedule();
    };
    playing = requestAnimationFrame(step);
    schedule();
  };
  const interrupts = ["wheel", "touchstart", "keydown"] as const;
  const onReplay = () => goTo(0);

  skip.addEventListener("click", onSkip);
  play.addEventListener("click", onPlay);
  for (const e of interrupts) window.addEventListener(e, stopPlay, { passive: true });
  replay.addEventListener("click", onReplay);
  target.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", measure, { passive: true });
  const observer = new ResizeObserver(measure);
  observer.observe(section);
  observer.observe(stage);
  measure();

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    target.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", measure);
    skip.removeEventListener("click", onSkip);
    play.removeEventListener("click", onPlay);
    for (const e of interrupts) window.removeEventListener(e, stopPlay);
    stopPlay();
    replay.removeEventListener("click", onReplay);
    ribbon?.dispose();
    letter.dispose();
  };
}
