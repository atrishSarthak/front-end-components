import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, X } from 'lucide-react';
import { HandNote } from '@/components/HandNote';
import { ScrollHint } from '@/components/ScrollHint';
import { site } from '@/config/site';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { breezeTiming, windMotion } from './lib/appearance';
import { assets, byId, maskSrc, TREE_HEIGHT, TREE_WIDTH, treeSrc, type Asset } from './lib/assets';
import { hasSaved, load, make, save, starter, withFixedLook, type Ornament, type Scene } from './lib/model';
import { Headline } from './components/Headline';
import { TreeLights } from './components/TreeLights';
import { WindFilter } from './components/WindFilter';
import './tree.css';
import { track } from '@/lib/track';

type Drag = { o: Ornament; el: HTMLElement; sx: number; sy: number; dx: number; dy: number; x: number; y: number; moved: boolean };

type Props = {
  /** The preloader has fully left. Continuous effects (wind) wait for this, so the sweep stays smooth. */
  settled: boolean;
};

/**
 * Scene 1: the Christmas tree decorator, ported from the jollybox experiment.
 * Behaviour is the original's; the store header, shop sections and in-page snow were removed.
 */
export function TreeScene({ settled }: Props) {
  const [history, setHistory] = useState<Scene[]>(() => [withFixedLook(load())]);
  // A first visit (nothing saved): the tree is decorated to start with, once its branches are known.
  const firstVisit = useRef(!hasSaved());
  const [index, setIndex] = useState(0);
  const scene = history[index];
  const [active, setActive] = useState<Asset | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  // After the entrance (with the music's note): the ornaments are lit and the rest dims, so
  // the handwritten note reads as the invitation. Gone after a few seconds, on a pick, or a scroll.
  const [cue, setCue] = useState(false);
  useEffect(() => {
    if (!settled) return;
    const show = window.setTimeout(() => setCue(true), 900);
    const hide = window.setTimeout(() => setCue(false), 2900);
    const scrolled = () => scrollY > 24 && setCue(false);
    window.addEventListener('scroll', scrolled, { passive: true });
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
      window.removeEventListener('scroll', scrolled);
    };
  }, [settled]);
  const [drawer, setDrawer] = useState(false);
  const [message, setMessage] = useState('Pick a little magic. Make it yours.');
  const [ready, setReady] = useState(false);

  const stage = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const mask = useRef<Uint8ClampedArray | null>(null);
  const keyPos = useRef({ x: 0.5, y: 0.45 });
  const drag = useRef<Drag | null>(null);

  const reduced = useReducedMotion();
  // The wind filter is applied from the start, standing still (scale 0 looks identical), so
  // the browser builds it while the preloader is still; once the entrance has landed
  // (settled) it only has to start moving. Switching it on at that moment froze the page.
  const windFilter = scene.windStrength > 0 && (!reduced || scene.allowWindMotion);
  const windAllowed = settled && windFilter;
  const wind = windMotion(scene.windStrength);
  const chosen = scene.ornaments.find((o) => o.id === selected);

  useEffect(() => {
    if (scene.ornaments.length === 10) setMessage('Looking magical already!');
  }, [scene.ornaments.length]);

  const commit = useCallback(
    (next: Scene) => {
      setHistory((h) => [...h.slice(0, index + 1), next]);
      setIndex(index + 1);
    },
    [index],
  );

  useEffect(() => {
    try {
      save(scene);
    } catch {
      setMessage('Your browser cannot save locally, so your decorations will reset on reload.');
    }
  }, [scene]);

  // The silhouette mask decides where a branch is.
  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = TREE_WIDTH;
      canvas.height = TREE_HEIGHT;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(image, 0, 0);
      mask.current = ctx.getImageData(0, 0, TREE_WIDTH, TREE_HEIGHT).data;
      if (firstVisit.current) {
        firstVisit.current = false;
        // Not an edit to undo: the tree simply starts this way.
        setHistory((h) => (h.length === 1 && !h[0].ornaments.length ? [withFixedLook({ ...h[0], ornaments: starter(validAt) })] : h));
      }
      setReady(true);
    };
    image.onerror = () => setMessage('Tree mask could not load. Please refresh to decorate.');
    image.src = maskSrc;
  }, []);

  const valid = useCallback((x: number, y: number) => validAt(x, y), []);
  function validAt(x: number, y: number) {
    return (
      !!mask.current &&
      x >= 0 &&
      x < 1 &&
      y >= 0 &&
      y < 0.965 &&
      mask.current[(Math.floor(y * TREE_HEIGHT) * TREE_WIDTH + Math.floor(x * TREE_WIDTH)) * 4 + 3] > 120
    );
  }

  function showPreview(x: number, y: number) {
    const r = stage.current?.getBoundingClientRect();
    const el = preview.current;
    if (!r || !el || !active) return;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.width = `${r.width * active.size}px`;
    const yes = valid((x - r.left) / r.width, (y - r.top) / r.height);
    el.style.opacity = yes ? '1' : '.35';
    el.dataset.valid = String(yes);
  }

  useEffect(() => {
    if (!active) return;
    const r = stage.current!.getBoundingClientRect();
    showPreview(r.left + keyPos.current.x * r.width, r.top + keyPos.current.y * r.height);
    let frame = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => showPreview(e.clientX, e.clientY));
      }
    };
    window.addEventListener('pointermove', move);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, valid]);

  // Dragging straight from a shelf onto the tree: press an ornament, carry it over, let go on
  // a branch. A press without moving is still a pick (then a click on the tree places it).
  const shelfDrag = useRef<{ sx: number; sy: number; moved: boolean } | null>(null);
  const placeAt = useRef<(clientX: number, clientY: number) => void>(() => {});
  placeAt.current = (clientX, clientY) => {
    const r = stage.current?.getBoundingClientRect();
    if (!r) return;
    const inside = clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
    if (inside && valid((clientX - r.left) / r.width, (clientY - r.top) / r.height))
      place((clientX - r.left) / r.width, (clientY - r.top) / r.height);
    else setActive(null);
  };
  function shelfDown(e: ReactPointerEvent<HTMLButtonElement>, a: Asset) {
    if (e.button !== 0 || !ready) return;
    choose(a);
    const r = stage.current?.getBoundingClientRect();
    if (r) keyPos.current = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    shelfDrag.current = { sx: e.clientX, sy: e.clientY, moved: false };
    const move = (ev: PointerEvent) => {
      const d = shelfDrag.current;
      if (d && Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 6) d.moved = true;
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      const d = shelfDrag.current;
      shelfDrag.current = null;
      if (d?.moved) placeAt.current(ev.clientX, ev.clientY);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  function choose(a: Asset) {
    setActive(a);
    setSelected(null);
    keyPos.current = { x: 0.5, y: 0.45 };
    setCue(false);
    setDrawer(false);
    setMessage(`${a.name} selected. Tap a branch, or use arrow keys and Enter.`);
    stage.current?.focus({ preventScroll: true });
  }

  function place(x: number, y: number) {
    if (!active) return;
    if (!valid(x, y)) {
      setMessage('Find a green branch to hang your ornament.');
      return;
    }
    const o = make(active, x, y, Math.max(-1, ...scene.ornaments.map((o) => o.layer)) + 1);
    commit({ ...scene, ornaments: [...scene.ornaments, o] });
    track('ornament_placed', { ornament: active.name });
    setActive(null);
    setMessage(scene.ornaments.length === 9 ? 'Looking magical already!' : `${active.name} placed. Beautiful choice.`);
  }

  function update(patch: Partial<Ornament>) {
    if (chosen) commit({ ...scene, ornaments: scene.ornaments.map((o) => (o.id === chosen.id ? { ...o, ...patch } : o)) });
  }

  function undo() {
    if (index) {
      setIndex(index - 1);
      setSelected(null);
      setActive(null);
      setMessage('Last change undone.');
    }
  }

  function redo() {
    if (index < history.length - 1) {
      setIndex(index + 1);
      setSelected(null);
      setActive(null);
      setMessage('Change restored.');
    }
  }

  function remove() {
    if (chosen) {
      commit({ ...scene, ornaments: scene.ornaments.filter((o) => o.id !== chosen.id) });
      setSelected(null);
      setMessage('Ornament removed.');
    }
  }

  // Keyboard: Escape cancels, Cmd/Ctrl+Z undo/redo, arrows + Enter place or move, Delete removes.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches('input,select,textarea')) return;
      if (e.key === 'Escape') {
        setActive(null);
        setSelected(null);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if (active && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(e.key)) {
        e.preventDefault();
        if (e.key === 'Enter') place(keyPos.current.x, keyPos.current.y);
        else {
          const d = e.shiftKey ? 0.003 : 0.015;
          keyPos.current = {
            x: Math.min(0.99, Math.max(0.01, keyPos.current.x + (e.key === 'ArrowRight' ? d : e.key === 'ArrowLeft' ? -d : 0))),
            y: Math.min(0.95, Math.max(0.01, keyPos.current.y + (e.key === 'ArrowDown' ? d : e.key === 'ArrowUp' ? -d : 0))),
          };
          const r = stage.current!.getBoundingClientRect();
          showPreview(r.left + keyPos.current.x * r.width, r.top + keyPos.current.y * r.height);
        }
      } else if (chosen && e.key === 'Delete') {
        e.preventDefault();
        remove();
      } else if (chosen && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const x = chosen.x + (e.key === 'ArrowRight' ? 0.01 : e.key === 'ArrowLeft' ? -0.01 : 0);
        const y = chosen.y + (e.key === 'ArrowDown' ? 0.01 : e.key === 'ArrowUp' ? -0.01 : 0);
        if (valid(x, y)) update({ x, y });
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  function dragStart(e: ReactPointerEvent<HTMLButtonElement>, o: Ornament) {
    if (active) return;
    e.stopPropagation();
    setSelected(o.id);
    const r = stage.current!.getBoundingClientRect();
    drag.current = {
      o,
      el: e.currentTarget,
      sx: e.clientX,
      sy: e.clientY,
      dx: e.clientX - (r.left + o.x * r.width),
      dy: e.clientY - (r.top + o.y * r.height),
      x: o.x,
      y: o.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function dragMove(e: ReactPointerEvent) {
    const d = drag.current;
    if (!d) return;
    const r = stage.current!.getBoundingClientRect();
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 3) d.moved = true;
    d.x = (e.clientX - r.left - d.dx) / r.width;
    d.y = (e.clientY - r.top - d.dy) / r.height;
    d.el.style.left = `${d.x * 100}%`;
    d.el.style.top = `${d.y * 100}%`;
    d.el.style.opacity = valid(d.x, d.y) ? '1' : '.4';
  }

  function dragEnd(cancel = false) {
    const d = drag.current;
    if (!d) return;
    d.el.style.opacity = '1';
    if (!cancel && d.moved && valid(d.x, d.y)) {
      commit({ ...scene, ornaments: scene.ornaments.map((o) => (o.id === d.o.id ? { ...o, x: d.x, y: d.y } : o)) });
      setMessage('Ornament moved.');
    } else {
      d.el.style.left = `${d.o.x * 100}%`;
      d.el.style.top = `${d.o.y * 100}%`;
      if (d.moved) setMessage('That spot is outside the branches. Ornament returned.');
    }
    drag.current = null;
  }

  function palette(category: Asset['category']) {
    return (
      <div className="palette">
        {assets
          .filter((a) => a.category === category)
          .map((a) => (
            <button
              key={a.id}
              className={`asset ${active?.id === a.id ? 'active' : ''}`}
              aria-label={`Add ${a.name}`}
              title={a.name}
              onPointerDown={(e) => shelfDown(e, a)}
              onClick={() => active?.id !== a.id && choose(a)}
              disabled={!ready}
            >
              <img src={a.src} alt="" draggable={false} />
              <span>{a.name}</span>
            </button>
          ))}
      </div>
    );
  }

  const stageStyle = {
    '--wind-angle': `${wind.angle}deg`,
    '--wind-return': `${wind.back}deg`,
    '--wind-settle': `${wind.settle}deg`,
    '--wind-flutter': `${wind.flutter}deg`,
    '--wind-lean': `${wind.lean}deg`,
    '--wind-cycle': `${wind.branchCycle}s`,
  } as CSSProperties;

  return (
    <div className="tree-scene" data-settled={settled}>
      <WindFilter enabled={windAllowed} strength={scene.windStrength} wind={wind} />
      <ScrollHint active={settled} once />

      <main id="home">
        {/* Hidden until the preloader's timeline plays the entrance (see revealTreeScene). */}
        <section className="intro">
          <p className="eyebrow" data-reveal>
            {site.tree.eyebrow}
          </p>
          <Headline lines={site.tree.headline} />
        </section>

        <section className="studio" data-cue={cue || undefined} aria-label="Christmas tree decorator">
          {/* Inside the studio (its own layer): over the tree, under the two shelves. */}
          <div className="tree-cue" data-shown={cue || undefined} aria-hidden="true" onClick={() => setCue(false)} />
          <aside className="side left" data-reveal>
            {palette('baubles')}
            <div className="handwritten">
              add more sparkle
              <br />
              to the tree <span>⤴</span>
            </div>
          </aside>

          <div className="tree-column" data-rise>
            <div
              className="tree-stage"
              data-wind-filter={windFilter}
              data-wind-enabled={windAllowed}
              data-wind-gusty={windAllowed && wind.gusty}
              style={stageStyle}
              ref={stage}
              tabIndex={0}
              role="group"
              aria-label="Decorating tree. Choose an ornament, then use arrows and Enter to place it."
              onContextMenu={(e) => {
                e.preventDefault();
                setActive(null);
              }}
              onClick={(e) => {
                if (drag.current) return;
                if (active) {
                  const r = e.currentTarget.getBoundingClientRect();
                  place((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
                } else if (e.target === e.currentTarget || ['tree-image', 'tree-sway'].some((c) => (e.target as HTMLElement).classList.contains(c)))
                  setSelected(null);
              }}
            >
              {/* Everything that bends with the wind. The stage itself never moves, so pointer
                  maths against its rectangle stays exact. */}
              <div className="tree-sway">
                <img className="tree-image" src={treeSrc} alt="Lush green Christmas fir tree" draggable={false} />
                <TreeLights scene={scene} />
                {scene.ornaments.map((o) => {
                  const a = byId[o.assetId];
                  const origin = `${o.anchor.x * 100}% ${o.anchor.y * 100}%`;
                  return (
                    <button
                      key={o.id}
                      aria-label={`Select ${a.name}`}
                      className={`placed ${o.id === selected ? 'selected' : ''}`}
                      style={{
                        left: `${o.x * 100}%`,
                        top: `${o.y * 100}%`,
                        width: `${a.size * o.scale * 100}%`,
                        zIndex: o.layer + 2,
                        transform: `translate(${-o.anchor.x * 100}%,${-o.anchor.y * 100}%) rotate(${o.rotation}deg)`,
                        transformOrigin: origin,
                      }}
                      onPointerDown={(e) => dragStart(e, o)}
                      onPointerMove={dragMove}
                      onPointerUp={() => dragEnd()}
                      onPointerCancel={() => dragEnd(true)}
                      onClick={(e) => {
                        if (!active) e.stopPropagation();
                      }}
                    >
                      <span className="ornament-breeze" style={{ ...breezeTiming(o.id), transformOrigin: origin } as CSSProperties}>
                        <motion.img
                          initial={reduced ? false : { rotate: -9, scale: 0.8, opacity: 0 }}
                          animate={{ rotate: [-9, 5, -2, 0], scale: 1, opacity: 1 }}
                          transition={{ duration: reduced ? 0 : 0.6, delay: 0 }}
                          style={{ transformOrigin: origin }}
                          src={a.src}
                          alt=""
                          draggable={false}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <aside className="side right" data-reveal>
            {palette('ornaments')}
          </aside>
        </section>

        {/* Read out to screen readers; not shown (the scene keeps its words to the handwritten note). */}
        <div className="status" role="status" aria-label="Decoration status" aria-live="polite">
          {message}
          {active && (
            <button onClick={() => setActive(null)}>
              Cancel <X size={12} />
            </button>
          )}
        </div>
      </main>

      {/* Phones: the ornaments in a drawer at the right edge, opened from its handle (CSS hides it on larger screens). */}
      <div className="side-drawer" data-open={drawer || undefined} data-cue={(cue && !drawer) || undefined}>
        <button type="button" className="side-drawer__handle" aria-expanded={drawer} aria-label={drawer ? 'Close the ornaments' : 'Open the ornaments'} onClick={() => {
          setCue(false);
          setDrawer(!drawer);
        }}>
          <ChevronLeft size={16} style={{ transform: drawer ? 'rotate(180deg)' : '' }} />
          <img src={assets[0].src} alt="" draggable={false} />
          <span>add</span>
        </button>
        <div className="side-drawer__panel">
          <p>Baubles</p>
          {palette('baubles')}
          <p>Ornaments</p>
          {palette('ornaments')}
        </div>
        <HandNote className="side-drawer__cue" arrow="after" arrowTurn={30}>
          add more sparkle
          <br />
          to the tree
        </HandNote>
      </div>

      {active && (
        <div
          ref={preview}
          className="floating"
          aria-hidden="true"
          style={{ transform: `translate(${-active.anchor.x * 100}%,${-active.anchor.y * 100}%)` }}
        >
          <img src={active.src} alt="" />
          <span>+</span>
        </div>
      )}
    </div>
  );
}
