"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";
import "@fontsource/nothing-you-could-do/400.css";
import type { PhotoBoxScene, SceneState } from "./scene/PhotoBoxScene";
import type { Photo } from "./types";

export type PhotoBoxProps = {
  /** Up to eight. The eighth stays in the box. Read once, when the box is built. */
  photos: Photo[];
  title: string;
  subtitle?: string;
  className?: string;
};

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (notify: () => void) => {
  const media = matchMedia(REDUCED);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};

const action =
  "pointer-events-auto rounded-sm px-3 py-2 text-[#f1e8d8] underline decoration-[#f1e8d8]/35 underline-offset-[6px] transition-colors hover:decoration-[#f1e8d8] focus-visible:outline-2 focus-visible:outline-[#f1e8d8]";

/** A cloth-covered box of photographs on a table. Fills its parent. */
export function PhotoBox({ photos, title, subtitle = "", className = "" }: PhotoBoxProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<PhotoBoxScene | null>(null);
  const contentRef = useRef({ photos, title, subtitle });
  const reducedMotion = useSyncExternalStore(subscribeReduced, () => matchMedia(REDUCED).matches, () => false);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [state, setState] = useState<SceneState>({ open: false, viewing: null, turned: false, hovered: null });
  const shown = photos.slice(0, 8);
  const { open, viewing, turned, hovered } = state;
  const caption = shown[viewing ?? hovered ?? -1];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    const fail = (error?: unknown) => {
      if (cancelled) return;
      if (error) console.error("The photo box could not be drawn", error);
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
        scene.look((viewing + (event.key === "ArrowRight" ? 1 : -1) + shown.length) % shown.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, viewing, shown.length]);

  if (status === "failed") {
    return (
      <div className={`grid h-full w-full grid-cols-2 content-start gap-4 overflow-auto bg-[#1b120d] p-6 md:grid-cols-4 ${className}`}>
        {shown.map((photo) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={photo.id} src={photo.src} alt={photo.alt} className="w-full border-8 border-[#f3efe6]" />
        ))}
      </div>
    );
  }

  return (
    <section
      aria-label={`${title}, a box of ${shown.length} photographs`}
      data-state={status === "loading" ? "loading" : viewing !== null ? "viewing" : open ? "open" : "closed"}
      className={`relative h-full w-full overflow-hidden bg-[#0d0907] font-sans ${className}`}
    >
      <canvas
        key={String(reducedMotion)}
        ref={canvasRef}
        aria-hidden
        className={`block h-full w-full touch-none transition-opacity duration-1000 ease-out ${status === "ready" ? "opacity-100" : "opacity-0"}`}
      />
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-1 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-[15px] text-[#f1e8d8] transition-opacity duration-500 [text-shadow:0_1px_12px_rgba(0,0,0,0.8)] ${status === "ready" ? "opacity-100" : "opacity-0"}`}
      >
        <p aria-live="polite" className="min-h-6 px-6 text-center">
          {caption && (viewing !== null || hovered !== null) ? (
            <>
              {caption.title}
              {caption.note && <span className="text-[#f1e8d8]/65">{`, ${caption.note}`}</span>}
              {viewing !== null && <span className="sr-only">{`. ${caption.alt}`}</span>}
            </>
          ) : null}
        </p>
        {viewing !== null ? (
          <div className="flex">
            <button type="button" className={action} onClick={() => sceneRef.current?.turn()}>
              {turned ? "See the picture" : "Turn it over"}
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
            {open ? "Put them away" : "Open the box"}
          </button>
        )}
      </div>
      {open && viewing === null && (
        <ul className="sr-only">
          {shown.map((photo, i) => (
            <li key={photo.id}>
              <button
                type="button"
                onFocus={() => sceneRef.current?.hover(i)}
                onBlur={() => sceneRef.current?.hover(null)}
                onClick={() => sceneRef.current?.look(i)}
              >
                {`Pick up ${photo.title}: ${photo.alt}`}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
