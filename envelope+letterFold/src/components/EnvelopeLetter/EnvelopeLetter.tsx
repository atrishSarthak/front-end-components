import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "@fontsource/instrument-serif/400.css";
import { ENVELOPE, LETTER } from "./dimensions";
import { Envelope } from "./envelope/Envelope";
import { preparePaperSurface } from "./envelope/paperSurface";
import { useMediaQuery, useResolvedTheme, type Theme } from "./hooks";
import { captureLetter } from "./letter/captureLetter";
import { LetterContent } from "./letter/LetterContent";
import { mountSequence } from "./timeline/mountSequence";
import { SECTION_HEIGHT } from "./timeline/stages";
import "./EnvelopeLetter.css";

export type EnvelopeLetterProps = {
  id?: string;
  className?: string;
  /** Colours the tabletop only; the paper stays ivory. */
  theme?: Theme;
  /** The letter's text. Read once on mount, when it is drawn onto the paper. */
  children?: ReactNode;
};

const layout = {
  "--li-scroll-height": SECTION_HEIGHT,
  "--li-envelope-width": `${ENVELOPE.width}px`,
  "--li-letter-width": `${LETTER.width}px`,
  "--li-letter-height": `${LETTER.height}px`,
} as CSSProperties;

/**
 * Scroll to untie the ribbon, open the envelope, draw out the folded letter and
 * unfold it. Do not place it inside an element that clips overflow: the stage is sticky.
 */
export function EnvelopeLetter({
  id = "the-opening",
  className = "",
  theme = "auto",
  children = <LetterContent />,
}: EnvelopeLetterProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const letterRef = useRef<HTMLElement>(null);
  const resolvedTheme = useResolvedTheme(theme, sectionRef);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [failed, setFailed] = useState(false);
  const isStatic = reducedMotion || failed;

  useEffect(() => {
    const section = sectionRef.current;
    const letter = letterRef.current;
    if (!section || !letter) return;
    section.dataset.liReady = String(isStatic);
    if (isStatic) return;

    let cancelled = false;
    let dispose: (() => void) | undefined;
    let revealFrame = 0;
    void (async () => {
      const [surfaceUrl, letterImage] = await Promise.all([preparePaperSurface(), captureLetter(letter)]);
      if (cancelled) return;
      section.style.setProperty("--li-paper-surface", `url("${surfaceUrl}")`);
      dispose = mountSequence(section, { letterImage, onContextLost: () => setFailed(true) });
      revealFrame = requestAnimationFrame(() => {
        section.dataset.liReady = "true";
      });
    })().catch((error) => {
      if (cancelled) return;
      console.error("Envelope letter could not start", error);
      setFailed(true);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(revealFrame);
      dispose?.();
    };
  }, [isStatic]);

  return (
    <section
      ref={sectionRef}
      id={id}
      className={`li-opening ${className}`.trim()}
      aria-label="A letter in an envelope"
      data-li-theme={resolvedTheme}
      data-li-ready="false"
      data-static={isStatic}
      style={layout}
    >
      <div className="li-stage">
        <Envelope />
        <article ref={letterRef} className="li-letter">{children}</article>
        <div className="li-stage-footer">
          <span className="li-scroll-cue">
            Scroll slowly to open
            <span className="li-cue-line" aria-hidden="true"><i /></span>
          </span>
          <button className="li-skip" type="button">Read the letter</button>
          <button className="li-replay" type="button">Experience it again</button>
        </div>
      </div>
    </section>
  );
}
