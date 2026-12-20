// @ts-nocheck
// Retained unchanged from the envelope-open experiment to preserve the approved motion.
// Add scroll distance only to the final withdrawal. The earlier bow motion
// and the later envelope/vellum sequence keep their approved pace.
const SCROLL_EXTENSION = .035;
const FINAL_START = .1637489716078054; // Original clock at ribbon progress .72.
const FINAL_END = .245;
const FINAL_LENGTH = FINAL_END - FINAL_START;
const EXTENDED_LENGTH = FINAL_LENGTH + SCROLL_EXTENSION;

function authoredClock(scrollClock) {
  if (scrollClock <= FINAL_START) return scrollClock;
  if (scrollClock >= FINAL_END + SCROLL_EXTENSION) {
    return scrollClock - SCROLL_EXTENSION;
  }
  const u = (scrollClock - FINAL_START) / EXTENDED_LENGTH;
  // Match the incoming/outgoing velocity while slowing the middle of the draw.
  return FINAL_START + FINAL_LENGTH * u
    + SCROLL_EXTENSION * u * (1 - u) * (1 - 2 * u);
}

// Navigation and the inspection slider target the same authored poses as before.
function scrollClock(authored) {
  if (authored <= FINAL_START) return authored;
  if (authored >= FINAL_END) return authored + SCROLL_EXTENSION;
  let low = FINAL_START;
  let high = FINAL_END + SCROLL_EXTENSION;
  for (let i = 0; i < 32; i++) {
    const mid = (low + high) / 2;
    if (authoredClock(mid) < authored) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

export { SCROLL_EXTENSION, authoredClock, scrollClock };
