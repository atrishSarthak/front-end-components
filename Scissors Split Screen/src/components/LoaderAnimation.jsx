import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

const NAVY = "#0B2A6B";
const PAPER = "#F3F5FA";
const INK = "#0A1630";

const HEADING = "Still in motion";

const DESCRIPTION = "A quiet pause between two movements, where every detail stays alive long after the animation ends.";

const WORDMARK = "w-full text-center whitespace-nowrap select-none font-black uppercase tracking-[-0.055em] leading-[0.85] text-[9.5vw]";

const ScissorsIcon = () => {
    return (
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
}

export const LoaderAnimation = () => {
    const containerRef = useRef(null);
    const topPanelRef = useRef(null);
    const bottomPanelRef = useRef(null);
    const whiteTextRef = useRef(null);
    const scissorRef = useRef(null);
    const counterRef = useRef(null);
    const dashedLineRef = useRef(null);
    const solidLineRef = useRef(null);

    const [isLoaded, setIsLoaded] = useState(false);

    useGSAP(() => {
        const tl = gsap.timeline({
            onComplete: () => setIsLoaded(true),
        });

        const dots = gsap.utils.toArray(".loader-dot");

        gsap.set(scissorRef.current, {
            xPercent: -50,
            yPercent: -50,
        });

        gsap.set(solidLineRef.current, {
            width: 0,
        });

        gsap.set(dashedLineRef.current, {
            clipPath: "inset(0 0 0 0)",
        });

        gsap.set(dots, {
            scale: 0,
            x: (i) => (i - 2) * 140 - 420,
        });

        const updateCuttingLine = () => {
            const container = containerRef.current;
            const scissors = scissorRef.current;
            const dashedLine = dashedLineRef.current;
            const solidLine = solidLineRef.current;

            if (!container || !scissors || !dashedLine || !solidLine) {
                return;
            }

            const containerRect = container.getBoundingClientRect();
            const scissorsRect = scissors.getBoundingClientRect();

            const cuttingX = scissorsRect.left + scissorsRect.width / 2 - containerRect.left;

            const progress = gsap.utils.clamp(
                0,
                containerRect.width,
                cuttingX
            );

            gsap.set(solidLine, {
                width: progress,
            });

            gsap.set(dashedLine, {
                clipPath: `inset(0 0 0 ${progress}px)`,
            });
        };

        updateCuttingLine();

        tl.to(scissorRef.current, {
            left: "106%",
            duration: 2.5,
            ease: "power1.inOut",
            onUpdate: updateCuttingLine,
        }, 0);

        tl.to(counterRef.current, {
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
        }, 0);

        tl.to(dots, {
            scale: 1,
            duration: 0.3,
            stagger: 0.15,
            ease: "back.out(2)",
        }, 0.2);

        tl.to(dots, {
            x: (i) => (i - 2) * 16,
            duration: 2.3,
            ease: "power2.inOut",
        }, 0.2);

        tl.addLabel("split", "+=0.3");

        const split = { p: 0 };

        tl.to(split, {
            p: 1,
            duration: 1.6,
            ease: "power3.inOut",
            onUpdate: () => {
                const p = split.p;

                gsap.set(topPanelRef.current, {
                    yPercent: -100 * p,
                });

                gsap.set(bottomPanelRef.current, {
                    yPercent: 100 * p,
                });

                if (whiteTextRef.current) {
                    whiteTextRef.current.style.clipPath = `inset(0 0 ${50 + 50 * p}% 0)`;
                }
            },
        }, "split");

        tl.to(dots, {
            x: (i) =>
                window.innerWidth / 2 + 60 + i * 150,
            duration: 1.6,
            ease: "power3.inOut",
        }, "split");

        window.addEventListener("resize", updateCuttingLine);

        return () => {
            window.removeEventListener("resize", updateCuttingLine);
        };
    }, { scope: containerRef });

    return (
        <div
            ref={containerRef}
            className="relative w-full h-screen overflow-hidden"
            style={{ backgroundColor: PAPER }}
        >
            <div className="absolute inset-0 z-0">

                <div className="absolute left-0 top-0 w-full px-6 pt-[2vh]">
                    <h1
                        className={WORDMARK}
                        style={{ color: NAVY }}
                    >
                        {HEADING}
                    </h1>
                </div>

                <div
                    className="absolute left-0 top-1/2 w-full h-0.5"
                    style={{ backgroundColor: NAVY }}
                />

                <div className="absolute left-0 top-1/2 w-full flex justify-center px-6 pt-10">
                    <p
                        className="max-w-162.5 text-center text-lg md:text-xl leading-relaxed font-medium"
                        style={{ color: INK }}
                    >
                        {DESCRIPTION}
                    </p>
                </div>

            </div>

            {!isLoaded && (
                <div className="absolute inset-0 z-50 pointer-events-none flex flex-col overflow-hidden">

                    <div
                        ref={topPanelRef}
                        className="absolute top-0 left-0 w-full h-1/2 z-20"
                        style={{ backgroundColor: NAVY }}
                    />

                    <div
                        ref={bottomPanelRef}
                        className="absolute bottom-0 left-0 w-full h-1/2 z-20"
                        style={{ backgroundColor: NAVY }}
                    />

                    <div
                        ref={whiteTextRef}
                        className="absolute inset-0 z-25"
                        style={{
                            clipPath: "inset(0 0 50% 0)",
                        }}
                    >
                        <div className="absolute left-0 top-0 w-full px-6 pt-[2vh]">
                            <h1 className={`${WORDMARK} text-white`}>
                                {HEADING}
                            </h1>
                        </div>
                    </div>

                    <div className="absolute inset-x-0 bottom-8 z-35 h-1.5">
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

                        <div className="absolute left-10 top-1/2 -translate-y-full -mt-3 z-20 text-white font-mono text-sm">
                            <span ref={counterRef}>0</span>
                        </div>

                        <div
                            ref={scissorRef}
                            className="absolute left-[5%] top-1/2 z-30 text-white select-none"
                        >
                            <ScissorsIcon />
                        </div>

                        <div className="absolute right-10 bottom-1/2 mb-3 z-20 text-white font-mono text-xs tracking-widest">
                            CUT ALONG LINE &gt;&gt;&gt;
                        </div>

                    </div>
                </div>
            )}

        </div>
    )
} 