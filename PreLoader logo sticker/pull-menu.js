import gsap from "gsap";

/**
 * Pull menu: a paper sheet hanging from the top of the screen with a "PULL ME" tab.
 *
 * Motion (all GSAP, interruptible at any point):
 *  - Pull down: the tab stretches as if tugged, the sheet drops PAST its resting spot,
 *    then springs back. Dotted rules draw in, words rise out of their slots, icons pop.
 *  - Push up: content leaves first, the sheet tugs DOWN (tab stretches), then snaps up
 *    with a small bounce at the top.
 *  - Hover (closed): the tab peeks down a touch, like it's inviting a pull.
 */
export function createPullMenu({
  label = "PULL ME",
  items = [],
  parent = document.body,
} = {}) {
  const root = document.createElement("div");
  root.className = "pull-menu";
  root.innerHTML = `
    <nav class="pm-sheet" id="pm-sheet" aria-label="Main menu" aria-hidden="true">
      <ul class="pm-list">
        ${items
          .map(
            (item) => `
          <li class="pm-row">
            <span class="pm-line"></span>
            <a class="pm-link" href="${item.href}" tabindex="-1">
              <span class="pm-mask"><span class="pm-text">${item.label}</span></span>
              <span class="pm-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8" /></svg>
              </span>
            </a>
          </li>`
          )
          .join("")}
      </ul>
    </nav>
    <button class="pull-tab" type="button" aria-expanded="false" aria-controls="pm-sheet">
      <span class="tab-paper">${label}</span>
    </button>`;
  parent.append(root);

  const sheet = root.querySelector(".pm-sheet");
  const tab = root.querySelector(".pull-tab");
  const paper = root.querySelector(".tab-paper");
  const links = [...root.querySelectorAll(".pm-link")];
  const texts = root.querySelectorAll(".pm-text");
  const lines = root.querySelectorAll(".pm-line");
  const icons = root.querySelectorAll(".pm-icon");

  let isOpen = false;
  let tl = null;

  const closedY = () => -sheet.offsetHeight;
  const busy = () => tl && tl.isActive();
  // How far the sheet travels past its target. Scales with the sheet, capped so it stays tasteful.
  const overshoot = () => Math.min(sheet.offsetHeight * 0.1, 70);

  function hideContent() {
    gsap.set(texts, { yPercent: 110 });
    gsap.set(lines, { scaleX: 0, transformOrigin: "0% 50%" });
    gsap.set(icons, { scale: 0, rotate: -90 });
  }

  gsap.set(root, { y: closedY() });
  hideContent();

  // Sheet height changes when fonts load or the window resizes: keep the closed sheet tucked away.
  new ResizeObserver(() => {
    if (!isOpen && !busy()) gsap.set(root, { y: closedY() });
  }).observe(sheet);

  function setA11y(open) {
    tab.setAttribute("aria-expanded", String(open));
    sheet.setAttribute("aria-hidden", String(!open));
    links.forEach((link) => (link.tabIndex = open ? 0 : -1));
  }

  function open() {
    isOpen = true;
    setA11y(true);
    tl?.kill();
    gsap.killTweensOf(root);

    tl = gsap
      .timeline()
      // the tug: tab stretches before the sheet gives way
      .to(paper, { scaleY: 1.2, duration: 0.16, ease: "power2.out" }, 0)
      // drop past the resting spot...
      .to(root, { y: overshoot(), duration: 0.55, ease: "power3.out" }, 0.08)
      // ...and spring back into place
      .to(root, { y: 0, duration: 1, ease: "elastic.out(1, 0.4)" }, 0.63)
      .to(paper, { scaleY: 1, duration: 1, ease: "elastic.out(1, 0.3)" }, 0.24)
      // content arrives as the sheet lands
      .to(lines, { scaleX: 1, duration: 0.8, ease: "power3.out", stagger: 0.07 }, 0.3)
      .to(texts, { yPercent: 0, duration: 0.8, ease: "power4.out", stagger: 0.07 }, 0.36)
      .to(icons, { scale: 1, rotate: 0, duration: 0.7, ease: "back.out(2.2)", stagger: 0.07 }, 0.5);
  }

  function close() {
    isOpen = false;
    setA11y(false);
    tl?.kill();
    gsap.killTweensOf(root);

    const fromEnd = { each: 0.05, from: "end" };
    tl = gsap
      .timeline({ onComplete: hideContent })
      // content leaves first, bottom row first
      .to(icons, { scale: 0, rotate: 90, duration: 0.3, ease: "power2.in", stagger: fromEnd }, 0)
      .to(texts, { yPercent: -110, duration: 0.4, ease: "power3.in", stagger: fromEnd }, 0)
      .to(lines, { scaleX: 0, transformOrigin: "100% 50%", duration: 0.45, ease: "power3.in", stagger: fromEnd }, 0)
      // the tug: pulled down and stretched before it lets go
      .to(root, { y: overshoot(), duration: 0.4, ease: "power2.out" }, 0.1)
      .to(paper, { scaleY: 1.25, duration: 0.4, ease: "power2.out" }, 0.1)
      // let go: snaps up a touch too far...
      .to(root, { y: () => closedY() - 14, duration: 0.6, ease: "power3.in" }, 0.5)
      .to(paper, { scaleY: 0.92, duration: 0.6, ease: "power3.in" }, 0.5)
      // ...and bounces into rest
      .to(root, { y: () => closedY(), duration: 0.9, ease: "elastic.out(1, 0.35)" }, 1.1)
      .to(paper, { scaleY: 1, duration: 0.9, ease: "elastic.out(1, 0.3)" }, 1.1);
  }

  tab.addEventListener("click", () => (isOpen ? close() : open()));
  links.forEach((link) => link.addEventListener("click", () => isOpen && close()));
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen) close();
  });

  // Peek: a small tease when hovering the closed tab
  tab.addEventListener("mouseenter", () => {
    if (isOpen || busy()) return;
    gsap.to(root, { y: closedY() + 12, duration: 0.5, ease: "power3.out", overwrite: true });
  });
  tab.addEventListener("mouseleave", () => {
    if (isOpen || busy()) return;
    gsap.to(root, { y: closedY(), duration: 0.9, ease: "elastic.out(1, 0.4)", overwrite: true });
  });

  return { open, close, toggle: () => (isOpen ? close() : open()), element: root };
}
