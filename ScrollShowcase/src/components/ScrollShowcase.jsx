import { sectionsData } from "../assets/assets";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { PhoneScreen } from "./PhoneScreens";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Layers cut from handPhone.png by scripts/build_phone_layers.py. Stacked
// over the empty hand (hand.png) they recreate the original photo exactly
// once a phone is in place: phone body, then the grip (fingertips over the
// bezel, the phone's shadow on the palm) on top.
const HAND_SRC = "/hand.png";
const PHONE_SRC = "/phone.png";
const GRIP_SRC = "/hand-grip.png";
const SCREEN_MASK_SRC = "/screen-mask.png";
// Every layer shares the photos' pixel grid.
const STAGE_W = 960;
const STAGE_H = 1090;
// Where the phone's body and screen glass sit in the photo (px).
const PHONE_BODY = { left: 210, top: 47, width: 402, height: 817 };
const SCREEN_BOX = { left: 227, top: 64, width: 367, height: 784 };
const PHONE_ORIGIN = "411px 455px";
// Slight grade so the brightly lit photo sits in the dark scene.
const PHOTO_FILTER = "brightness(0.9) contrast(1.05) saturate(0.9)";
// Poses a phone flies in from / out to: off the top of the frame, closer to
// the camera and tilted in 3D, so it reads as passing in front of the hand.
const PHONE_ENTER_FROM = {
  x: 430,
  y: -1150,
  rotation: 16,
  rotationX: 18,
  rotationY: -28,
  scale: 1.18,
};
const PHONE_EXIT_TO = {
  x: -560,
  y: -1100,
  rotation: -18,
  rotationX: 14,
  rotationY: 28,
  scale: 1.14,
};
const PHONE_AT_REST = {
  x: 0,
  y: 0,
  rotation: 0,
  rotationX: 0,
  rotationY: 0,
  scale: 1,
};

const getStageScale = () =>
  Math.min(
    (window.innerHeight * 0.95) / STAGE_H,
    (window.innerWidth * 0.48) / STAGE_W,
    1,
  );

export const ScrollShowcase = () => {
  const containerRef = useRef(null);
  const [stageScale, setStageScale] = useState(getStageScale);

  useEffect(() => {
    const onResize = () => setStageScale(getStageScale());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useGSAP(
    () => {
      const textSection = gsap.utils.toArray(".text-section");
      const phones = gsap.utils.toArray(".phone");
      const totalSlides = sectionsData.length;

      gsap.set(textSection.slice(1), {
        opacity: 0,
        y: 30,
      });

      const shadows = gsap.utils.toArray(".phone-shadow");
      const grip = containerRef.current.querySelector(".hand-grip");
      const handRig = containerRef.current.querySelector(".hand-rig");

      gsap.set(phones, {
        transformOrigin: PHONE_ORIGIN,
        transformPerspective: 1600,
      });
      // Waiting phones stay hidden until their entrance starts.
      gsap.set(phones.slice(1), { ...PHONE_ENTER_FROM, autoAlpha: 0 });
      // A phone only casts its own shadow while in the air; at rest the grip
      // layer carries the photo's real shadow.
      gsap.set(shadows.slice(1), { opacity: 1 });
      gsap.set(shadows[0], { opacity: 0 });

      // Timeline layout: a HOLD at the start, one 1-unit transition per slide
      // change, and a HOLD at the end. The holds give the first and last
      // slides real scroll room so they don't get skipped at the edges.
      const HOLD = 0.5;
      const totalDuration = HOLD * 2 + (totalSlides - 1);
      const stagePoints = sectionsData.map(
        (_, i) => (HOLD + i) / totalDuration,
      );
      const firstStage = stagePoints[0];
      const lastStage = stagePoints[stagePoints.length - 1];

      // Snap to the next/previous stage in the scroll direction. Inside the
      // edge holds, only snap back onto the stage when scrolling inward;
      // scrolling outward is left alone so you can leave the section.
      const snapToStage = (value, self) => {
        const dir = self.direction;
        if (value <= firstStage) return dir < 0 ? value : firstStage;
        if (value >= lastStage) return dir > 0 ? value : lastStage;
        return dir > 0
          ? stagePoints.find((p) => p >= value)
          : stagePoints.findLast((p) => p <= value);
      };

      // Index of the last stage at or before a progress value (-1 = before
      // the first stage).
      const stageIndexAt = (progress) =>
        stagePoints.findLastIndex((p) => p <= progress + 1e-4);

      // The stage the user has settled on. Scrolling down can only advance
      // one stage past it; it updates once scrolling stops, so a hard scroll
      // down still shows every slide. Scrolling up is unrestricted.
      let settledStage = -1;
      const settle = () => {
        settledStage = stageIndexAt(masterTl.scrollTrigger.progress);
      };
      const settleOnRefresh = (self) => {
        settledStage = stageIndexAt(self.progress);
      };

      const masterTl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: `+=${totalDuration * 100}%`,
          pin: true,
          scrub: 1,
          onRefresh: settleOnRefresh,
          onUpdate: (self) => {
            if (self.direction < 0) {
              settledStage = stageIndexAt(self.progress);
              return;
            }
            if (settledStage >= totalSlides - 1) return;
            const maxProgress = stagePoints[settledStage + 1];
            if (self.progress > maxProgress) {
              self.scroll(self.start + maxProgress * (self.end - self.start));
            }
          },
          snap: {
            snapTo: snapToStage,
            inertia: false,
            delay: 0.05,
            duration: { min: 0.3, max: 0.8 },
            ease: "power1.inOut",
          },
        },
      });

      masterTl.to({}, { duration: HOLD });

      textSection.forEach((textSec, index) => {
        if (index === 0) return;

        const prevText = textSection[index - 1];
        const prevPhone = phones[index - 1];
        const currentPhone = phones[index];

        const label = `slide-${index}`;
        masterTl.add(label);

        const prevShadow = shadows[index - 1];
        const currentShadow = shadows[index];

        masterTl
          .to(prevText, { opacity: 0, y: -30, duration: 0.6 }, label)
          .to(textSec, { opacity: 1, y: 0, duration: 0.6 }, `${label}+=0.3`);

        masterTl
          // The fingers let go: the grip fades back to the empty hand.
          .to(grip, { opacity: 0, duration: 0.12, ease: "none" }, label)
          // The old phone lifts out toward the camera and flies off.
          .to(prevShadow, { opacity: 1, duration: 0.15 }, label)
          .to(
            prevPhone,
            { ...PHONE_EXIT_TO, duration: 0.5, ease: "power2.in" },
            `${label}+=0.06`,
          )
          // Hidden again once it is out of frame.
          .to(
            prevPhone,
            { autoAlpha: 0, duration: 0.01, ease: "none" },
            `${label}+=0.56`,
          )
          // The new phone swoops in and settles into the palm.
          .to(
            currentPhone,
            { autoAlpha: 1, duration: 0.01, ease: "none" },
            `${label}+=0.4`,
          )
          .to(
            currentPhone,
            { ...PHONE_AT_REST, duration: 0.48, ease: "power3.out" },
            `${label}+=0.4`,
          )
          .to(currentShadow, { opacity: 0, duration: 0.12 }, `${label}+=0.8`)
          // The fingers close around it and the hand gives a little under
          // its weight.
          .to(
            grip,
            { opacity: 1, duration: 0.14, ease: "none" },
            `${label}+=0.84`,
          )
          .to(
            handRig,
            { y: 10, duration: 0.07, ease: "power1.out" },
            `${label}+=0.84`,
          )
          .to(
            handRig,
            { y: 0, duration: 0.09, ease: "power1.inOut" },
            `${label}+=0.91`,
          );
      });

      masterTl.to({}, { duration: HOLD });

      ScrollTrigger.addEventListener("scrollEnd", settle);
      return () => ScrollTrigger.removeEventListener("scrollEnd", settle);
    },
    { scope: containerRef },
  );

  return (
    <section
      ref={containerRef}
      className="relative w-full h-screen bg-black text-white overflow-hidden font-sans select-none"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 h-full items-center px-12 md:px-24 relative z-10">
        <div className="relative h-96 flex items-center">
          {sectionsData.map((section, index) => (
            <div
              key={index}
              className="text-section absolute inset-0 flex flex-col justify-center"
            >
              <span className="text-xs tracking-widest text-red-500 font-bold mb-4 uppercase">
                {section.tag}
              </span>
              <h2 className="text-3xl md:text-5xl font-bold leading-snug max-w-xl text-white">
                {section.text}
              </h2>
            </div>
          ))}
        </div>

        <div className="relative w-full h-full">
          {/* Hand + phone stage in the photos' pixel grid, scaled to fit. */}
          <div
            className="absolute bottom-0 right-0 origin-bottom-right pointer-events-none"
            style={{
              width: STAGE_W,
              height: STAGE_H,
              transform: `scale(${stageScale})`,
            }}
          >
            <div className="hand-rig absolute inset-0">
              <img
                src={HAND_SRC}
                alt=""
                className="absolute inset-0 w-full h-full"
                style={{ filter: PHOTO_FILTER }}
              />

              {sectionsData.map((section, index) => (
                <div key={index} className="phone absolute inset-0">
                  <div
                    className="phone-shadow absolute rounded-[70px] bg-black/60 blur-[30px]"
                    style={{ ...PHONE_BODY, translate: "30px 50px" }}
                  />
                  <img
                    src={PHONE_SRC}
                    alt=""
                    className="absolute inset-0 w-full h-full"
                    style={{ filter: PHOTO_FILTER }}
                  />
                  <div
                    className="absolute overflow-hidden"
                    style={{
                      ...SCREEN_BOX,
                      maskImage: `url(${SCREEN_MASK_SRC})`,
                      WebkitMaskImage: `url(${SCREEN_MASK_SRC})`,
                      maskPosition: `-${SCREEN_BOX.left}px -${SCREEN_BOX.top}px`,
                      WebkitMaskPosition: `-${SCREEN_BOX.left}px -${SCREEN_BOX.top}px`,
                      maskSize: `${STAGE_W}px ${STAGE_H}px`,
                      WebkitMaskSize: `${STAGE_W}px ${STAGE_H}px`,
                      maskRepeat: "no-repeat",
                      WebkitMaskRepeat: "no-repeat",
                    }}
                  >
                    <PhoneScreen
                      screen={section.screen}
                      width={SCREEN_BOX.width}
                    />
                  </div>
                </div>
              ))}

              <img
                src={GRIP_SRC}
                alt=""
                className="hand-grip absolute inset-0 w-full h-full"
                style={{ filter: PHOTO_FILTER }}
              />
            </div>

            {/* fade the wrist into the background at the bottom edge */}
            <div className="absolute inset-x-0 bottom-0 h-1/5 bg-linear-to-t from-black to-transparent" />
          </div>
        </div>
      </div>
    </section>
  );
};
