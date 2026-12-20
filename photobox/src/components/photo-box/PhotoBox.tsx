"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";
import "@fontsource/nothing-you-could-do/400.css";
import type { PhotoBoxScene, SceneState } from "./scene/PhotoBoxScene";
import type { Strip } from "./types";

export type PhotoBoxProps = {
  /** Photo-booth strips of four frames. Four are laid out on the table, the rest stay in the box. */
  strips: Strip[];
  to: string;
  from: string;
  /** Handwritten on the card that lies on top. */
  message: string;
  /** Printed under the pictures, as a booth does. */
  stamp?: string;
  className?: string;
};

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (notify: () => void) => {
  const media = matchMedia(REDUCED);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};

const frameSrc = (frame: Strip["frames"][number]) => (typeof frame === "string" ? frame : frame.src);

const action =
  "pointer-events-auto rounded-sm px-3 py-2 text-[#f3e6d4] underline decoration-[#f3e6d4]/35 underline-offset-[6px] transition-colors hover:decoration-[#f3e6d4] focus-visible:outline-2 focus-visible:outline-[#f3e6d4]";

/** A wrapped Christmas present holding a card and photo-booth strips, on a table. Fills its parent. */
export function PhotoBox({ strips, to, from, message, stamp = "Christmas", className = "" }: PhotoBoxProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<PhotoBoxScene | null>(null);
  const contentRef = useRef({ strips, letter: { to, from, message }, stamp });
  const reducedMotion = useSyncExternalStore(subscribeReduced, () => matchMedia(REDUCED).matches, () => false);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [state, setState] = useState<SceneState>({ open: false, viewing: null, turned: false, hovered: null });
  const shown = strips.slice(0, 8);
  const items = [
    { id: "card", title: `A card from ${from}`, alt: message },
    ...shown.map((strip, i) => ({ id: strip.id, title: strip.note ?? `Photo strip ${i + 1}`, alt: strip.alt })),
  ];
  const { open, viewing, turned, hovered } = state;
  const caption = items[viewing ?? hovered ?? -1];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    const fail = (error?: unknown) => {
      if (cancelled) return;
      if (error) console.error("The present could not be drawn", error);
      setStatus("failed");
    };
    const lost = (event: Event) => {
      event.preventDefault();
      fail();
    };
    canvas.addEventListener("webglcontextlost", lost);
    void (async () => {
      const { PhotoBoxScene } = await import("./scene/PhotoBoxScene");
      if (cancelled) return;
      const scene = await PhotoBoxScene.create(canvas, {
        ...contentRef.current, reducedMotion, onChange: setState, cancelled: () => cancelled,
      });
      if (!scene) return;
      sceneRef.current = scene;
      observer = new ResizeObserver(() => scene.resize());
      observer.observe(canvas);
      setStatus("ready");
    })().catch(fail);
    return () => {
      cancelled = true;
      observer?.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      const scene = sceneRef.current;
      if (!scene) return;
      if (event.key === "Escape") {
        if (viewing === null) scene.close();
        else scene.look(null);
      } else if (viewing !== null && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
        event.preventDefault();
        scene.look((viewing + (event.key === "ArrowRight" ? 1 : -1) + items.length) % items.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, viewing, items.length]);

  if (status === "failed") {
    return (
      <div className={`h-full w-full overflow-auto bg-[#160d09] p-6 text-[#f3e6d4] ${className}`}>
        <p className="mx-auto max-w-prose whitespace-pre-line pb-8 text-lg">{`Dear ${to},\n${message}\nlove, ${from}`}</p>
        <div className="flex flex-wrap justify-center gap-6">
          {shown.map((strip) => (
            <figure key={strip.id} className="w-36 bg-[#f5f3ef] p-2" aria-label={strip.alt}>
              {strip.frames.slice(0, 4).map((frame, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={frameSrc(frame)} alt="" className={`mb-1.5 aspect-[4/3] w-full object-cover ${strip.tone === "color" ? "" : "grayscale"}`} />
              ))}
            </figure>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label={`A present for ${to} from ${from}: a card and ${shown.length} photo strips`}
      data-state={status === "loading" ? "loading" : viewing !== null ? "viewing" : open ? "open" : "closed"}
      className={`relative h-full w-full overflow-hidden bg-[#0a0605] font-sans ${className}`}
    >
      <canvas
        key={String(reducedMotion)}
        ref={canvasRef}
        aria-hidden
        className={`block h-full w-full touch-none transition-opacity duration-1000 ease-out ${status === "ready" ? "opacity-100" : "opacity-0"}`}
      />
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-1 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-[15px] text-[#f3e6d4] transition-opacity duration-500 [text-shadow:0_1px_12px_rgba(0,0,0,0.8)] ${status === "ready" ? "opacity-100" : "opacity-0"}`}
      >
        <p aria-live="polite" className="min-h-6 px-6 text-center">
          {caption && (viewing !== null || hovered !== null) ? (
            <>
              {caption.title}
              {viewing !== null && <span className="sr-only">{`. ${caption.alt}`}</span>}
            </>
          ) : null}
        </p>
        {viewing !== null ? (
          <div className="flex">
            <button type="button" className={action} onClick={() => sceneRef.current?.turn()}>
              {turned ? "Turn it back" : "Turn it over"}
            </button>
            <button type="button" className={action} onClick={() => sceneRef.current?.look(null)}>
              Put it down
            </button>
          </div>
        ) : (
          <button
            type="button"
            className={action}
            aria-expanded={open}
            disabled={status !== "ready"}
            onClick={() => (open ? sceneRef.current?.close() : sceneRef.current?.open())}
          >
            {open ? "Put them back" : "Open the present"}
          </button>
        )}
      </div>
      {open && viewing === null && (
        <ul className="sr-only">
          {items.map((item, i) => (
            <li key={item.id}>
              <button
                type="button"
                onFocus={() => sceneRef.current?.hover(i)}
                onBlur={() => sceneRef.current?.hover(null)}
                onClick={() => sceneRef.current?.look(i)}
              >
                {`Pick up ${item.title}: ${item.alt}`}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
