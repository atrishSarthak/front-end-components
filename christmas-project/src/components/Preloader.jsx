"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { HEADING, COLORS, WORDMARK, TARTAN } from "@/config/site";

gsap.registerPlugin(useGSAP);

const tartanFill = {
  backgroundImage: `url(${TARTAN})`,
  backgroundSize: "cover",
  backgroundPosition: "center",
};

const ScissorsIcon = () => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="6" cy="6" r="3" />
    <path d="M8.12 8.12 12 12" />
    <path d="M20 4 8.12 15.88" />
    <circle cx="6" cy="18" r="3" />
    <path d="M14.8 14.8 20 20" />
  </svg>
);

// Scissors split-screen preloader. Sits fixed over the page, cuts along the
// middle, splits open to reveal what's underneath, then unmounts and calls onComplete.
export default function Preloader({ onSplit, onComplete }) {
  const containerRef = useRef(null);
  const topPanelRef = useRef(null);
  const bottomPanelRef = useRef(null);
  const whiteTextRef = useRef(null);
  const scissorRef = useRef(null);
  const counterRef = useRef(null);
  const dashedLineRef = useRef(null);
  const solidLineRef = useRef(null);
  const topRiderRef = useRef(null);
  const dotsRiderRef = useRef(null);

  const [isLoaded, setIsLoaded] = useState(false);

  useGSAP(
    () => {
      const tl = gsap.timeline({
        onComplete: () => {
          setIsLoaded(true);
          onComplete?.();
        },
      });

      const dots = gsap.utils.toArray(".loader-dot");

      gsap.set(scissorRef.current, { xPercent: -50, yPercent: -50 });
      gsap.set(solidLineRef.current, { width: 0 });
      gsap.set(dashedLineRef.current, { clipPath: "inset(0 0 0 0)" });
      gsap.set(dots, { scale: 0, x: (i) => (i - 2) * 140 - 420 });

      const updateCuttingLine = () => {
        const container = containerRef.current;
        const scissors = scissorRef.current;
        const dashedLine = dashedLineRef.current;
        const solidLine = solidLineRef.current;
        if (!container || !scissors || !dashedLine || !solidLine) return;

        const containerRect = container.getBoundingClientRect();
        const scissorsRect = scissors.getBoundingClientRect();
        const cuttingX =
          scissorsRect.left + scissorsRect.width / 2 - containerRect.left;
        const progress = gsap.utils.clamp(0, containerRect.width, cuttingX);

        gsap.set(solidLine, { width: progress });
        gsap.set(dashedLine, { clipPath: `inset(0 0 0 ${progress}px)` });
      };

      updateCuttingLine();

      tl.to(
        scissorRef.current,
        {
          left: "106%",
          duration: 2.5,
          ease: "power1.inOut",
          onUpdate: updateCuttingLine,
        },
        0
      );

      tl.to(
        counterRef.current,
        {
          innerText: 100,
          duration: 2.5,
          snap: { innerText: 1 },
          onUpdate: function () {
            if (counterRef.current) {
              counterRef.current.textContent = Math.round(
                Number(this.targets()[0].innerText)
              );
            }
          },
        },
        0
      );

      tl.to(
        dots,
        { scale: 1, duration: 0.3, stagger: 0.15, ease: "back.out(2)" },
        0.2
      );

      tl.to(
        dots,
        { x: (i) => (i - 2) * 16, duration: 2.3, ease: "power2.inOut" },
        0.2
      );

      tl.addLabel("split", "+=0.3");

      const split = { p: 0 };

      tl.to(
        split,
        {
          p: 1,
          duration: 1.6,
          ease: "power3.inOut",
          onUpdate: () => {
            const p = split.p;
            gsap.set(topPanelRef.current, { yPercent: -100 * p });
            gsap.set(bottomPanelRef.current, { yPercent: 100 * p });
            // Dots ride down with the bottom panel.
            gsap.set(dotsRiderRef.current, { y: (window.innerHeight / 2) * p });
            if (whiteTextRef.current) {
              whiteTextRef.current.style.clipPath = `inset(0 0 ${50 + 50 * p}% 0)`;
            }
          },
        },
        "split"
      );

      // Fire the moment the panels start to open (snow starts here).
      tl.call(() => onSplit?.(), null, "split");

      // Counter + "cut along line" dissolve softly as the split begins.
      tl.to(
        topRiderRef.current,
        { opacity: 0, duration: 0.8, ease: "power2.inOut" },
        "split"
      );

      tl.to(
        solidLineRef.current,
        { opacity: 0, duration: 0.3, ease: "power1.out" },
        "split"
      );

      tl.to(
        dots,
        {
          x: (i) => window.innerWidth / 2 + 60 + i * 150,
          duration: 1.6,
          ease: "power3.inOut",
        },
        "split"
      );

      window.addEventListener("resize", updateCuttingLine);
      return () => window.removeEventListener("resize", updateCuttingLine);
    },
    { scope: containerRef }
  );

  if (isLoaded) return null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 pointer-events-none flex flex-col overflow-hidden"
    >
      <div
        ref={topPanelRef}
        className="absolute top-0 left-0 w-full h-1/2 z-20 overflow-hidden"
        style={{ backgroundColor: COLORS.panel }}
      >
        {/* Full-viewport fabric, so the two halves join into one seamless cloth */}
        <div className="absolute inset-x-0 top-0 h-[200%]" style={tartanFill} />
      </div>
      <div
        ref={bottomPanelRef}
        className="absolute bottom-0 left-0 w-full h-1/2 z-20 overflow-hidden"
        style={{ backgroundColor: COLORS.panel }}
      >
        <div className="absolute inset-x-0 bottom-0 h-[200%]" style={tartanFill} />
      </div>

      <div
        ref={whiteTextRef}
        className="absolute inset-0 z-25"
        style={{ clipPath: "inset(0 0 50% 0)" }}
      >
        <div className="absolute left-0 top-0 w-full px-6 pt-[2vh]">
          <h1 className={WORDMARK} style={{ color: COLORS.loaderText }}>
            {HEADING}
          </h1>
        </div>
      </div>

      <div ref={dotsRiderRef} className="absolute inset-x-0 bottom-8 z-35 h-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="loader-dot absolute left-1/2 top-0 w-1.5 h-1.5 -ml-0.75 rounded-full bg-white"
          />
        ))}
      </div>

      <div className="absolute inset-0 z-30 pointer-events-none">
        <div
          ref={dashedLineRef}
          className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 z-10"
          style={{
            backgroundImage:
              "repeating-linear-gradient(to right, white 0px, white 7px, transparent 7px, transparent 14px)",
            clipPath: "inset(0 0 0 0)",
          }}
        />
        <div
          ref={solidLineRef}
          className="absolute left-0 top-1/2 h-0.5 bg-white -translate-y-1/2 z-11"
          style={{ width: 0 }}
        />
        <div ref={topRiderRef} className="absolute inset-0 z-20">
          <div className="absolute left-10 top-1/2 -translate-y-full -mt-3 text-white font-mono text-sm">
            <span ref={counterRef}>0</span>
          </div>
          <div className="absolute right-10 bottom-1/2 mb-3 text-white font-mono text-xs tracking-widest">
            CUT ALONG LINE &gt;&gt;&gt;
          </div>
        </div>
        <div
          ref={scissorRef}
          className="absolute left-[5%] top-1/2 z-30 text-white select-none"
        >
          <ScissorsIcon />
        </div>
      </div>
    </div>
  );
}
