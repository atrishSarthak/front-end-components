import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowDown, ArrowUp, ChevronDown, Copy, Download, Move, Redo2, RotateCcw, Sparkles, Trash2, Undo2, X } from 'lucide-react';
import { site } from '@/config/site';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { breezeTiming, windMotion } from './lib/appearance';
import { assets, byId, maskSrc, TREE_HEIGHT, TREE_WIDTH, treeSrc, type Asset } from './lib/assets';
import { exportTree } from './lib/export';
import { empty, load, make, save, surprise, type LightColor, type Ornament, type Scene } from './lib/model';
import { Headline } from './components/Headline';
import { Modal } from './components/Modal';
import { SceneTuning } from './components/SceneTuning';
import { TreeLights } from './components/TreeLights';
import { WindFilter } from './components/WindFilter';
import './tree.css';

type Drag = { o: Ornament; el: HTMLElement; sx: number; sy: number; dx: number; dy: number; x: number; y: number; moved: boolean };
type Tab = Asset['category'] | 'lights';

type Props = {
  /** The preloader has fully left. Continuous effects (wind) wait for this, so the sweep stays smooth. */
  settled: boolean;
};

/**
 * Scene 1: the Christmas tree decorator, ported from the jollybox experiment.
 * Behaviour is the original's; the store header, shop sections and in-page snow were removed.
 */
export function TreeScene({ settled }: Props) {
  const [history, setHistory] = useState<Scene[]>(() => [load()]);
  const [index, setIndex] = useState(0);
  const scene = history[index];
  const [active, setActive] = useState<Asset | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('baubles');
  const [drawer, setDrawer] = useState(true);
  const [message, setMessage] = useState('Pick a little magic. Make it yours.');
  const [dialog, setDialog] = useState<'reset' | 'surprise' | null>(null);
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);
  const [auto, setAuto] = useState(false);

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
      setMessage('Your browser cannot save locally. Use Save My Tree to keep a PNG.');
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
      setReady(true);
    };
    image.onerror = () => setMessage('Tree mask could not load. Please refresh to decorate.');
    image.src = maskSrc;
  }, []);

  const valid = useCallback(
    (x: number, y: number) => !!mask.current && x >= 0 && x < 1 && y >= 0 && y < 0.965 && mask.current[(Math.floor(y * TREE_HEIGHT) * TREE_WIDTH + Math.floor(x * TREE_WIDTH)) * 4 + 3] > 120,
    [],
  );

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

  function choose(a: Asset) {
    setActive(a);
    setSelected(null);
    keyPos.current = { x: 0.5, y: 0.45 };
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
    setActive(null);
    setSelected(o.id);
    setAuto(false);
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
        setDialog(null);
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
    drag.current = { o, el: e.currentTarget, sx: e.clientX, sy: e.clientY, dx: e.clientX - (r.left + o.x * r.width), dy: e.clientY - (r.top + o.y * r.height), x: o.x, y: o.y, moved: false };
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

  function runSurprise() {
    setAuto(true);
    commit({ ...surprise(valid), windStrength: scene.windStrength, brightness: scene.brightness, allowWindMotion: scene.allowWindMotion });
    setSelected(null);
    setActive(null);
    setDialog(null);
    setMessage('Looking magical already! A little surprise, just for you.');
  }

  function changeLight(light: LightColor) {
    commit({ ...scene, light });
  }

  function palette(category: Asset['category']) {
    return (
      <div className="palette">
        {assets
          .filter((a) => a.category === category)
          .map((a) => (
            <button key={a.id} className={`asset ${active?.id === a.id ? 'active' : ''}`} aria-label={`Add ${a.name}`} title={a.name} onClick={() => choose(a)} disabled={!ready}>
              <img src={a.src} alt="" draggable={false} />
              <span>{a.name}</span>
            </button>
          ))}
      </div>
    );
  }

  function tuning() {
    return (
      <SceneTuning
        scene={scene}
        reduced={reduced}
        onChange={(patch) => {
          if ('windStrength' in patch || 'allowWindMotion' in patch) setSelected(null);
          commit({ ...scene, ...patch });
        }}
      />
    );
  }

  function lightControls() {
    return (
      <>
        <div className="light-options">
          {(['off', 'snow', 'gold', 'rainbow'] as const).map((v, i) => (
            <button key={v} aria-pressed={scene.light === v} onClick={() => changeLight(v)}>
              <span className={`bulb ${v}`} />
              <span>
                {['Off', 'Snow Glow', 'Golden Glow', 'Rainbow Magic'][i]}
                <small>{['A natural beauty', 'Cool White', 'Warm White', 'Multicolor'][i]}</small>
              </span>
            </button>
          ))}
        </div>
        <label className="mode-label">
          Lighting mode{' '}
          <select aria-label="Lighting mode" value={scene.mode} onChange={(e) => commit({ ...scene, mode: e.target.value as Scene['mode'] })}>
            <option value="steady">Steady</option>
            <option value="twinkle">Twinkle</option>
            <option value="wave">Slow Wave</option>
          </select>
        </label>
      </>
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

      <main id="home">
        {/* Hidden until the preloader's timeline plays the entrance (see revealTreeScene). */}
        <section className="intro">
          <p className="eyebrow" data-reveal>
            {site.tree.eyebrow}
          </p>
          <Headline lines={site.tree.headline} />
        </section>

        <section className="studio" aria-label="Christmas tree decorator">
          <aside className="side left" data-reveal>
            <span className="section-number">01 / THE SPARKLE</span>
            <h2>Christmas Baubles</h2>
            <p>A little sparkle goes a long way.</p>
            {palette('baubles')}
            <div className="handwritten">
              a little sparkle,
              <br />a lot of you <span>⤴</span>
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
                } else if (e.target === e.currentTarget || ['tree-image', 'tree-sway'].some((c) => (e.target as HTMLElement).classList.contains(c))) setSelected(null);
              }}
            >
              {/* Everything that bends with the wind. The stage itself never moves, so pointer
                  maths against its rectangle stays exact. */}
              <div className="tree-sway">
                <img className="tree-image" src={treeSrc} alt="Lush green Christmas fir tree" draggable={false} />
                <TreeLights scene={scene} />
                {scene.ornaments.map((o, i) => {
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
                        if (!active) {
                          e.stopPropagation();
                          setSelected(o.id);
                        }
                      }}
                    >
                      <span className="ornament-breeze" style={{ ...breezeTiming(o.id), transformOrigin: origin } as CSSProperties}>
                        <motion.img
                          initial={reduced ? false : { rotate: -9, scale: 0.8, opacity: 0 }}
                          animate={{ rotate: [-9, 5, -2, 0], scale: 1, opacity: 1 }}
                          transition={{ duration: reduced ? 0 : 0.6, delay: auto && !reduced ? i * 0.07 : 0 }}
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
            <div className="tree-caption" data-reveal>
              <span className="live-dot" />
              {scene.ornaments.length} ornament{scene.ornaments.length !== 1 ? 's' : ''} placed
              <span className="caption-divider">/</span>made with a little imagination
            </div>
          </div>

          <aside className="side right" data-reveal>
            <span className="section-number">02 / THE WONDER</span>
            <h2>Magical Ornaments</h2>
            <p>Find your favorite little treasures.</p>
            {palette('ornaments')}
            <button aria-label="Surprise Me" className="magic-button" disabled={!ready} onClick={() => (scene.ornaments.length ? setDialog('surprise') : runSurprise())}>
              <Sparkles size={16} /> Surprise Me <span>↗</span>
            </button>
            <small className="surprise-note">Let a little magic take the lead.</small>
          </aside>
        </section>

        <div className="status" role="status" aria-label="Decoration status" aria-live="polite">
          {message}
          {active && (
            <button onClick={() => setActive(null)}>
              Cancel <X size={12} />
            </button>
          )}
        </div>

        {chosen && (
          <div className="editing" role="toolbar" aria-label="Edit selected ornament">
            <span>{byId[chosen.assetId].name}</span>
            <button
              title="Move using arrow keys"
              aria-label="Move ornament"
              onClick={() => {
                stage.current?.focus();
                setMessage('Use arrow keys to move your selected ornament. Or drag it to a branch.');
              }}
            >
              <Move size={16} />
            </button>
            <label>
              Rotate
              <input
                aria-label="Ornament rotation"
                type="range"
                min={-byId[chosen.assetId].rotationLimit}
                max={byId[chosen.assetId].rotationLimit}
                value={chosen.rotation}
                onChange={(e) => update({ rotation: +e.target.value })}
              />
            </label>
            <label>
              Size
              <input aria-label="Ornament size" type="range" min=".5" max="1.8" step=".05" value={chosen.scale} onChange={(e) => update({ scale: +e.target.value })} />
            </label>
            <button
              aria-label="Duplicate ornament"
              title="Duplicate"
              onClick={() => {
                const nudged = valid(chosen.x + 0.025, chosen.y + 0.015);
                const o = { ...chosen, id: crypto.randomUUID(), x: nudged ? chosen.x + 0.025 : chosen.x, y: nudged ? chosen.y + 0.015 : chosen.y, layer: Math.max(...scene.ornaments.map((o) => o.layer)) + 1 };
                commit({ ...scene, ornaments: [...scene.ornaments, o] });
                setSelected(o.id);
              }}
            >
              <Copy size={16} />
            </button>
            <button aria-label="Bring Forward" title="Bring Forward" onClick={() => update({ layer: Math.max(...scene.ornaments.map((o) => o.layer)) + 1 })}>
              <ArrowUp size={16} />
            </button>
            <button
              aria-label="Send Backward"
              title="Send Backward"
              onClick={() => {
                const order = [...scene.ornaments].sort((a, b) => a.layer - b.layer).filter((o) => o.id !== chosen.id);
                commit({ ...scene, ornaments: [chosen, ...order].map((o, i) => ({ ...o, layer: i })) });
              }}
            >
              <ArrowDown size={16} />
            </button>
            <button aria-label="Remove ornament" title="Remove" onClick={remove}>
              <Trash2 size={16} />
            </button>
            <button aria-label="Close editing toolbar" onClick={() => setSelected(null)}>
              <X size={16} />
            </button>
          </div>
        )}

        <section className="light-bar" data-reveal>
          <div>
            <h2>Light Up Your Tree</h2>
            <p>Choose a little extra magic.</p>
          </div>
          {lightControls()}
          <button className="magic-switch" onClick={() => changeLight(scene.light === 'off' ? 'gold' : 'off')}>
            <Sparkles size={15} />
            {scene.light === 'off' ? 'Turn On the Magic' : 'Turn Off the Magic'}
          </button>
        </section>

        <div className="desktop-tuning">{tuning()}</div>

        <div className="actions">
          <div>
            <button onClick={undo} disabled={!index}>
              <Undo2 size={15} /> Undo
            </button>
            <button onClick={redo} disabled={index === history.length - 1}>
              <Redo2 size={15} /> Redo
            </button>
            <span />
            <button onClick={() => (scene.ornaments.length || scene.light !== 'off' ? setDialog('reset') : setMessage('A fresh tree is ready for you.'))}>
              <RotateCcw size={14} /> Start Over
            </button>
          </div>
          <button
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                await exportTree(scene);
                setMessage('Your Christmas tree is ready — PNG downloaded.');
              } catch {
                setMessage('We could not export your tree. Please try again.');
              } finally {
                setSaving(false);
              }
            }}
          >
            <Download size={16} />
            {saving ? 'Saving your magic…' : 'Save My Tree'}
          </button>
        </div>
      </main>

      <section className={`mobile-drawer ${drawer ? 'expanded' : ''}`} aria-label="Decoration drawer">
        <div className="drawer-tabs">
          {(['baubles', 'ornaments', 'lights'] as const).map((t) => (
            <button
              aria-pressed={tab === t}
              key={t}
              onClick={() => {
                setTab(t);
                setDrawer(true);
              }}
            >
              {t}
            </button>
          ))}
          <button aria-label={drawer ? 'Collapse decorations' : 'Expand decorations'} onClick={() => setDrawer(!drawer)}>
            <ChevronDown size={17} style={{ transform: drawer ? '' : 'rotate(180deg)' }} />
          </button>
        </div>
        {drawer && (
          <div className="drawer-content">
            {tab === 'lights' ? (
              <>
                {lightControls()}
                {tuning()}
              </>
            ) : (
              palette(tab)
            )}
          </div>
        )}
        <button className="mobile-surprise" onClick={() => (scene.ornaments.length ? setDialog('surprise') : runSurprise())} disabled={!ready}>
          <Sparkles size={13} /> Surprise Me
        </button>
      </section>

      {active && (
        <div ref={preview} className="floating" aria-hidden="true" style={{ transform: `translate(${-active.anchor.x * 100}%,${-active.anchor.y * 100}%)` }}>
          <img src={active.src} alt="" />
          <span>+</span>
        </div>
      )}

      {dialog && (
        <Modal close={() => setDialog(null)}>
          <span className="eyebrow">A LITTLE CHRISTMAS MAGIC</span>
          <h2>{dialog === 'reset' ? 'A fresh little start?' : 'A little Christmas surprise?'}</h2>
          <p>{dialog === 'reset' ? 'Remove all decorations and create a brand-new Christmas tree.' : 'Replace your decorations with a beautifully balanced surprise tree.'}</p>
          <div className="dialog-actions">
            <button onClick={() => setDialog(null)}>Keep Decorating</button>
            <button
              className="primary"
              onClick={() => {
                if (dialog === 'surprise') runSurprise();
                else {
                  commit(empty());
                  setDialog(null);
                  setSelected(null);
                  setActive(null);
                  setMessage('A fresh tree. A whole new little world.');
                }
              }}
            >
              {dialog === 'reset' ? 'Start Over' : 'Surprise Me'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
