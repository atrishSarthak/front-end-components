import * as THREE from "three";
import type { Letter, Strip } from "../types";
import { Accumulator } from "./accumulator";
import { CARD, STRIP, drawCard, drawCardBack, drawStrip, drawStripBack, drawTag, loadFonts } from "./artwork";
import { BOX, LID, LID_SEAT, STACK_TOP, createBase, createLid } from "./box";
import { layoutFor, separate, type Layout, type Spot } from "./layout";
import { createLighting, createRoom } from "./lighting";
import { loadMaterials, type Materials } from "./materials";
import { Print } from "./print";
import { PoseSpring, STEP, ScalarSpring } from "./springs";

export type SceneState = { open: boolean; viewing: number | null; turned: boolean; hovered: number | null };

type Place = "box" | "table";
type Item = {
  print: Print;
  place: Place;
  spot: Spot;
  order: number;
  /** Seconds to wait before moving, and whether the sheet is clear of the box walls. */
  delay: number;
  passage: "none" | "leaving" | "entering";
};

const FOV = 24;
const STILL_FRAMES = 72;
/**
 * While something moves slowly, as when a hovered print lifts, the rest of the picture keeps
 * blending frames as if it held this many, so it stays sharp and soft-shadowed throughout. The
 * moving object itself is drawn afresh each frame.
 */
const GENTLE_HISTORY = 8;
/** Camera layer that marks objects in motion. */
const MOVING = 1;
const GAP = 0.11;
/** A sheet held in the hand bows away from you at the edges. */
const HELD_CURL = -0.0075;
const CLEARANCE = BOX.height + 3.2;
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const UP = new THREE.Vector3(0, 1, 0);
const rad = THREE.MathUtils.degToRad;
const BOUNDS = new THREE.Box3(), AREA = new THREE.Vector4(), LAST_AREA = new THREE.Vector4(), CORNER = new THREE.Vector3();
const BACK = new THREE.Vector3(), RIGHT = new THREE.Vector3(), UP_VIEW = new THREE.Vector3(), POINT = new THREE.Vector3();

export class PhotoBoxScene {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 4, 600);
  private readonly accumulator: Accumulator;
  private readonly lighting: ReturnType<typeof createLighting>;
  private readonly room: THREE.WebGLRenderTarget;
  private readonly shade: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly shadeLevel = new ScalarSpring(0, 7);
  private readonly base: THREE.Group;
  private readonly lid: THREE.Group;
  private readonly lidPose = new PoseSpring(6.5, 0.95);
  private lidPassage: "none" | "leaving" | "entering" = "none";
  private lidDelay = 0;
  private lidOff = false;
  /** Camera: look-at x and z, elevation, azimuth, distance. */
  private readonly view = [0, 0, 40, 0, 100].map((v) => new ScalarSpring(v, 3.6, 1, 4e-3));
  private items: Item[] = [];
  private layout: Layout;
  private width = 1;
  private height = 1;
  private state: SceneState = { open: false, viewing: null, turned: false, hovered: null };
  private lidHover = false;
  private tilt = { x: new ScalarSpring(0, 8), y: new ScalarSpring(0, 8) };
  private topOrder = 0;
  private drag: { item: Item; dx: number; dz: number; startX: number; startY: number; moved: boolean } | null = null;
  private readonly ray = new THREE.Raycaster();
  private frameRequest = 0;
  private lastTime = 0;
  private stillCount = 0;
  /** How many frames' worth the averaged picture holds. */
  private history = 0;
  private sample = 0;
  private wasGentle = false;
  private debt = 0;
  /** Share of full resolution used while things move, tuned to the machine. */
  private motionDetail = 1;
  private slowFrames = 0;

  static async create(canvas: HTMLCanvasElement, options: {
    strips: Strip[]; letter: Letter; stamp: string; reducedMotion: boolean;
    onChange: (state: SceneState) => void; cancelled: () => boolean;
  }) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const strips = options.strips.slice(0, 8);
    try {
      const [materials] = await Promise.all([loadMaterials(anisotropy), loadFonts()]);
      const fronts = await Promise.all(strips.map((s, i) => drawStrip(s, options.stamp, anisotropy, i + 1)));
      if (options.cancelled()) {
        materials.dispose();
        fronts.forEach((t) => t.dispose());
        renderer.dispose();
        return null;
      }
      const prints = [
        new Print(0, CARD.width, CARD.height, drawCard(options.letter, anisotropy), drawCardBack(anisotropy), materials, "matte"),
        ...strips.map((s, i) =>
          new Print(i + 1, STRIP.width, STRIP.height, fronts[i], drawStripBack(s, i, anisotropy), materials, "gloss")),
      ];
      const tag = drawTag(options.letter, anisotropy);
      return new PhotoBoxScene(canvas, renderer, materials, prints, tag, options.reducedMotion, options.onChange);
    } catch (error) {
      renderer.dispose();
      throw error;
    }
  }

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly renderer: THREE.WebGLRenderer,
    private readonly materials: Materials,
    prints: Print[],
    private readonly tag: THREE.Texture,
    private readonly reducedMotion: boolean,
    private readonly onChange: (state: SceneState) => void,
  ) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    this.accumulator = new Accumulator(renderer);
    this.room = createRoom(renderer);
    this.scene.environment = this.room.texture;
    this.scene.environmentIntensity = 0.6;
    this.scene.background = new THREE.Color(0x0a0605);
    this.lighting = createLighting(this.scene);

    const top = new THREE.PlaneGeometry(330, 330);
    const uv = top.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4.4 + 0.13, uv.getY(i) * 4.4 + 0.31);
    const table = new THREE.Mesh(top, materials.table);
    table.rotation.x = -Math.PI / 2;
    table.receiveShadow = true;
    this.scene.add(table);

    this.base = createBase(materials);
        this.lid = createLid(materials, tag);
    this.scene.add(this.base, this.lid);

    // Falls between the print in hand and everything left on the table.
    this.shade = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshBasicMaterial({ color: 0x070403, transparent: true, opacity: 0, depthWrite: false }),
    );
    this.shade.visible = false;
    this.camera.add(this.shade);
    this.scene.add(this.camera);

    this.layout = layoutFor(1.6);
    this.items = prints.map((print, i) => ({
      print, place: "box", spot: { x: 0, z: 0, rot: 0 }, order: prints.length - i, delay: 0, passage: "none",
    }));
    this.topOrder = prints.length;
    prints.forEach((p) => this.scene.add(p.group));
    this.resize();

    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerup", this.onPointerUp);
    canvas.addEventListener("pointercancel", this.onPointerUp);
    canvas.addEventListener("pointerleave", this.onPointerLeave);
  }

  /* ------------------------------- Commands ------------------------------- */

  open() {
    if (this.state.open) return;
    this.lidOff = true;
    this.lidPassage = "leaving";
    this.lidDelay = 0;
    this.items.forEach((item, i) => {
      const spot = this.layout.prints[i];
      if (!spot) return; // the last print stays in the box
      item.place = "table";
      item.spot = { ...spot };
      item.order = i + 1;
      item.passage = "leaving";
      item.delay = 0.62 + i * 0.13;
    });
    this.topOrder = this.items.length;
    this.lidHover = false;
    this.update({ open: true, hovered: null });
  }

  close() {
    if (!this.state.open) return;
    const out = this.items.filter((i) => i.place === "table").sort((a, b) => b.order - a.order);
    const count = this.items.length;
    out.forEach((item, i) => {
      item.place = "box";
      item.passage = "entering";
      item.delay = i * 0.1;
    });
    // Gathered from the top down, so the last one lifted ends on top.
    const kept = this.items.filter((i) => !out.includes(i)).sort((a, b) => a.order - b.order);
    [...kept, ...out].forEach((item, i) => (item.order = i + 1));
    this.topOrder = count;
    this.lidOff = false;
    this.lidPassage = "entering";
    this.lidDelay = 0.75 + out.length * 0.1;
    this.drag = null;
    this.update({ open: false, viewing: null, turned: false, hovered: null });
  }

  look(index: number | null) {
    if (index !== null && !this.state.open) return;
    const previous = this.state.viewing;
    if (previous !== null && previous !== index) {
      const item = this.items[previous];
      if (item.place === "box") item.passage = "entering";
      else item.order = ++this.topOrder;
    }
    if (index !== null) {
      const item = this.items[index];
      item.delay = 0;
      item.passage = item.place === "box" ? "leaving" : "none";
    }
    this.tilt.x.target = this.tilt.y.target = 0;
    this.update({ viewing: index, turned: false, hovered: null });
  }

  turn() {
    if (this.state.viewing !== null) this.update({ turned: !this.state.turned });
  }

  hover(index: number | null) {
    if (this.state.viewing === null && index !== this.state.hovered) this.update({ hovered: index });
  }

  private update(patch: Partial<SceneState>) {
    this.state = { ...this.state, ...patch };
    this.onChange(this.state);
    this.wake();
  }

  /* -------------------------------- Framing ------------------------------- */

  resize() {
    const width = this.canvas.clientWidth, height = this.canvas.clientHeight;
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    const ratio = Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.motionDetail = ratio > 1.5 ? 0.7 : 1;
    this.history = 0;
    this.accumulator.setSize(Math.round(width * ratio), Math.round(height * ratio));
    this.camera.aspect = width / height;
    const next = layoutFor(this.camera.aspect);
    if (next !== this.layout) {
      this.layout = next;
      this.items.forEach((item, i) => {
        if (item.place === "table" && next.prints[i]) item.spot = { ...next.prints[i] };
      });
    }
    this.camera.updateProjectionMatrix();
    this.base.position.set(this.layout.box.x, 0, this.layout.box.z);
    this.base.rotation.y = rad(this.layout.box.rot);
    this.lighting.frame(Math.max(this.layout.open.width, this.layout.open.depth) * 0.56);
    this.aim();
    this.snap();
    this.wake();
  }

  /** Puts everything straight where it belongs. */
  private snap() {
    this.view.forEach((s) => s.snap());
    this.placeCamera();
    this.items.forEach((item) => {
      item.passage = "none";
      item.delay = 0;
    });
    this.lidPassage = "none";
    this.lidDelay = 0;
    this.steer(0);
    this.lidPose.snap();
    this.shadeLevel.snap();
    this.items.forEach(({ print }) => {
      print.pose.snap();
      print.curl.snap();
    });
  }

  /** Pulls the camera back until everything that matters is in view, above the caption. */
  private aim() {
    const { open, closed, box } = this.layout;
    const o = this.state.open;
    let tx = o ? open.x : box.x + closed.dx, tz = o ? open.z : box.z + closed.dz;
    const elevation = o ? open.elevation : closed.elevation, azimuth = o ? 0 : closed.azimuth;
    const e = rad(elevation), a = rad(azimuth);
    BACK.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    RIGHT.set(Math.cos(a), 0, -Math.sin(a));
    UP_VIEW.crossVectors(BACK, RIGHT);
    const points: [number, number, number][] = [];
    if (o) {
      for (const sx of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) points.push([open.x + sx * open.width, 0, open.z + sz * open.depth]);
    } else {
      for (const sx of [-10, 10]) for (const sz of [-7.5, 7.5]) for (const y of [0, 9]) points.push([box.x + sx, y, box.z + sz]);
      // Table in front of the box, so it sits clear of the caption.
      points.push([box.x - 10, 0, box.z + 11], [box.x + 10, 0, box.z + 11]);
    }
    const tanV = Math.tan(rad(FOV / 2)) * 0.84, tanH = Math.tan(rad(FOV / 2)) * this.camera.aspect * 0.94;
    // Centre on what is there: shift the aim across the table until the view is balanced.
    for (let pass = 0; pass < 2; pass++) {
      let minR = Infinity, maxR = -Infinity, minU = Infinity, maxU = -Infinity;
      for (const [x, y, z] of points) {
        POINT.set(x - tx, y, z - tz);
        const r = POINT.dot(RIGHT), u = POINT.dot(UP_VIEW);
        minR = Math.min(minR, r); maxR = Math.max(maxR, r); minU = Math.min(minU, u); maxU = Math.max(maxU, u);
      }
      const across = (minR + maxR) / 2, along = (minU + maxU) / 2 / Math.sin(e);
      tx += RIGHT.x * across - Math.sin(a) * along;
      tz += RIGHT.z * across - Math.cos(a) * along;
    }
    let distance = 0;
    for (const [x, y, z] of points) {
      POINT.set(x - tx, y, z - tz);
      const depth = POINT.dot(BACK);
      distance = Math.max(distance, depth + Math.abs(POINT.dot(UP_VIEW)) / tanV, depth + Math.abs(POINT.dot(RIGHT)) / tanH);
    }
    const targets = [tx, tz, elevation, azimuth, distance];
    this.view.forEach((s, i) => (s.target = targets[i]));
  }

  private placeCamera() {
    const [x, z, elevation, azimuth, distance] = this.view.map((s) => s.value);
    const e = rad(elevation), a = rad(azimuth);
    const lift = 3 * (1 - Math.min(1, Math.max(0, (elevation - 40) / 30)));
    this.camera.position.set(
      x + Math.sin(a) * Math.cos(e) * distance, lift + Math.sin(e) * distance, z + Math.cos(a) * Math.cos(e) * distance,
    );
    this.camera.lookAt(x, lift, z);
    this.camera.updateMatrixWorld();
  }

  /* -------------------------------- Motion -------------------------------- */

  private inBox(item: Item, spot: Spot) {
    const portrait = item.print.height > item.print.width;
    const n = item.print.index;
    const r = rad(this.layout.box.rot);
    const jx = Math.sin(n * 4.1) * 0.35, jz = Math.sin(n * 7.7) * 0.28;
    spot.x = this.layout.box.x + jx * Math.cos(r) + jz * Math.sin(r);
    spot.z = this.layout.box.z - jx * Math.sin(r) + jz * Math.cos(r);
    spot.rot = this.layout.box.rot + (portrait ? 90 : 0) + Math.sin(n * 2.7) * 1.1;
    return STACK_TOP + 0.04 + item.order * 0.05;
  }

  /** Sets every spring's target for this instant. */
  private steer(dt: number) {
    const { viewing, hovered, turned } = this.state;
    const spot: Spot = { x: 0, z: 0, rot: 0 };

    for (const item of this.items) {
      const { pose, curl } = item.print;
      const index = item.print.index;
      if (item.delay > 0) {
        item.delay -= dt;
        continue;
      }
      if (this.drag?.item === item && this.drag.moved) {
        curl.target = item.print.restCurl + THREE.MathUtils.clamp(-pose.velocity.y * 0.0005, -0.02, 0.02) + pose.velocity.length() * 0.00012;
        continue;
      }
      let rest: number;
      if (item.place === "box") rest = this.inBox(item, spot);
      else {
        Object.assign(spot, item.spot);
        rest = 0.03 + item.order * GAP;
      }
      const dx = spot.x - pose.position.x, dz = spot.z - pose.position.z;
      const away = Math.hypot(dx, dz);
      pose.stiffness = 8.5;
      pose.damping = 0.92;

      if (item.passage === "leaving") {
        // Straight up until the sheet clears the walls.
        pose.targetPosition.set(this.layout.box.x, CLEARANCE + 2.5, this.layout.box.z);
        if (pose.position.y > CLEARANCE - 1) item.passage = "none";
        pose.stiffness = 10;
      } else if (viewing === index) {
        const tan = Math.tan(rad(FOV / 2));
        const roomTall = this.height < 560 ? 0.6 : 0.66;
        const distance = Math.max(item.print.height / (2 * tan * roomTall), item.print.width / (2 * tan * this.camera.aspect * 0.84));
        pose.targetPosition.set(0, distance * tan * 0.07, -distance).applyMatrix4(this.camera.matrixWorld);
        const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.tilt.x.value - 0.06, this.tilt.y.value + 0.05 + (turned ? Math.PI : 0), -0.008));
        pose.targetRotation.copy(this.camera.quaternion).multiply(lean);
        pose.stiffness = 6.8;
        pose.damping = 0.9;
        curl.target = HELD_CURL * (turned ? -1 : 1) + THREE.MathUtils.clamp(pose.angular.y * 0.002, -0.012, 0.012);
        continue;
      } else if (item.passage === "entering") {
        pose.targetPosition.set(spot.x, CLEARANCE + 1.5, spot.z);
        if (away < 0.35) item.passage = "none";
        if (pose.position.y < CLEARANCE && away > 11) pose.targetPosition.y += 2;
      } else {
        // Carried through the air, coming down only as it arrives.
        pose.targetPosition.set(spot.x, rest + Math.min(CLEARANCE, Math.max(0, away - 0.15) * 0.55), spot.z);
        if (hovered === index && away < 2) pose.targetPosition.y += item.place === "box" ? 1 : 1.5;
      }
      pose.targetRotation.setFromAxisAngle(UP, rad(spot.rot)).multiply(FLAT);
      if (hovered === index && away < 2 && item.place === "table") {
        pose.targetRotation.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.07));
      }
      curl.target = item.print.restCurl + THREE.MathUtils.clamp(-pose.velocity.y * 0.0006, -0.022, 0.022);
    }

    // The lid
    const lid = this.lidPose;
    if (this.lidDelay > 0) this.lidDelay -= dt;
    else {
      const { box } = this.layout;
      const goal = this.lidOff ? this.layout.lid : box;
      const away = Math.hypot(goal.x - lid.position.x, goal.z - lid.position.z);
      const seat = this.lidOff ? 0 : LID_SEAT;
      lid.stiffness = 6.5;
      if (this.lidPassage === "leaving") {
        lid.targetPosition.set(box.x, LID_SEAT + 8, box.z);
        if (lid.position.y > LID_SEAT + 4.5) this.lidPassage = "none";
      } else if (this.lidPassage === "entering") {
        lid.targetPosition.set(goal.x, LID_SEAT + 5, goal.z);
        if (away < 0.12 && lid.velocity.length() < 3) this.lidPassage = "none";
      } else {
        lid.targetPosition.set(goal.x, seat + Math.min(9, Math.max(0, away - 0.1) * 0.6), goal.z);
        if (!this.lidOff && away < 0.5) lid.stiffness = 5; // air escaping as it seats
      }
      lid.targetRotation.setFromAxisAngle(UP, rad(goal.rot));
      if (this.lidHover && !this.state.open && this.lidPassage === "none") {
        lid.targetPosition.y += 0.45;
        lid.targetRotation.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.035));
      }
    }
    this.shadeLevel.target = viewing === null ? 0 : 0.66;
  }

  private advance(elapsed: number) {
    this.debt = Math.min(this.debt + elapsed, 0.05);
    while (this.debt >= STEP) {
      this.debt -= STEP;
      this.view.forEach((s) => s.step());
      this.tilt.x.step();
      this.tilt.y.step();
      this.placeCamera();
      this.steer(STEP);
      this.shadeLevel.step();
      this.lidPose.step();
      for (const { print } of this.items) {
        print.pose.step();
        print.curl.step();
      }
    }
  }

  private get resting() {
    return (
      !this.drag?.moved && this.lidDelay <= 0 && this.lidPassage === "none" && this.lidPose.resting && this.shadeLevel.resting &&
      this.tilt.x.resting && this.tilt.y.resting && this.view.every((s) => s.resting) &&
      this.items.every((i) => i.delay <= 0 && i.passage === "none" && i.print.pose.resting && i.print.curl.resting)
    );
  }

  private wake() {
    this.stillCount = 0;
    delete this.canvas.dataset.settled;
    if (!this.frameRequest) {
      this.lastTime = performance.now();
      this.frameRequest = requestAnimationFrame(this.tick);
    }
  }

  private readonly tick = (now: number) => {
    this.frameRequest = 0;
    this.aim();
    if (this.reducedMotion) {
      this.snap();
      this.tilt.x.snap();
      this.tilt.y.snap();
    }
    this.steer(0); // a new target has to be known before asking whether anything is at rest
    const moving = !this.resting;
    if (moving) {
      this.advance(Math.min(0.05, (now - this.lastTime) / 1000));
      this.stillCount = 0;
    }
    const fast = moving && this.fast;
    if (fast) this.pace(now - this.lastTime);
    this.lastTime = now;
    this.draw(moving, fast);
    if (this.stillCount < STILL_FRAMES) this.frameRequest = requestAnimationFrame(this.tick);
    else this.canvas.dataset.settled = "true";
  };

  /** Movement must stay fluid, so detail gives way first. It returns the instant things rest. */
  private pace(interval: number) {
    if (interval > 18 && interval < 120) this.slowFrames++;
    else this.slowFrames = Math.max(0, this.slowFrames - 0.25);
    if (this.slowFrames > 3 && this.motionDetail > 0.45) {
      this.motionDetail = Math.max(0.45, this.motionDetail - 0.12);
      this.slowFrames = 0;
    }
  }

  /**
   * The part of the picture a slow movement can change: what moves, the table under it where
   * its shadow falls, and wherever it was last frame. In drawing-buffer pixels.
   */
  private screenArea(joinLast: boolean) {
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    if (BOUNDS.isEmpty()) {
      AREA.set(0, 0, 0, 0);
    } else {
      BOUNDS.min.set(BOUNDS.min.x - 4, 0, BOUNDS.min.z - 4);
      BOUNDS.max.x += 4;
      BOUNDS.max.z += 4;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < 8; i++) {
        CORNER.set(i & 1 ? BOUNDS.max.x : BOUNDS.min.x, i & 2 ? BOUNDS.max.y : BOUNDS.min.y, i & 4 ? BOUNDS.max.z : BOUNDS.min.z)
          .project(this.camera);
        x0 = Math.min(x0, CORNER.x); x1 = Math.max(x1, CORNER.x);
        y0 = Math.min(y0, CORNER.y); y1 = Math.max(y1, CORNER.y);
      }
      const left = Math.max(0, Math.floor(((x0 + 1) / 2) * size.x) - 8);
      const bottom = Math.max(0, Math.floor(((y0 + 1) / 2) * size.y) - 8);
      const right = Math.min(size.x, Math.ceil(((x1 + 1) / 2) * size.x) + 8);
      const top = Math.min(size.y, Math.ceil(((y1 + 1) / 2) * size.y) + 8);
      AREA.set(left, bottom, Math.max(0, right - left), Math.max(0, top - bottom));
    }
    if (joinLast && LAST_AREA.z > 0) {
      const right = Math.max(AREA.x + AREA.z, LAST_AREA.x + LAST_AREA.z), top = Math.max(AREA.y + AREA.w, LAST_AREA.y + LAST_AREA.w);
      if (AREA.z > 0) {
        AREA.x = Math.min(AREA.x, LAST_AREA.x);
        AREA.y = Math.min(AREA.y, LAST_AREA.y);
      } else AREA.copy(LAST_AREA);
      AREA.z = right - AREA.x;
      AREA.w = top - AREA.y;
    }
    LAST_AREA.copy(AREA);
    return AREA;
  }

  /**
   * Whether the view changes too much from frame to frame to blend frames. Only then is the
   * picture drawn afresh each frame, at reduced detail if the machine needs it.
   */
  private get fast() {
    if (this.drag?.moved || !this.shadeLevel.resting || !this.view.every((s) => s.resting)) return true;
    const quick = (pose: PoseSpring) => pose.velocity.lengthSq() > 400 || pose.angular.lengthSq() > 4;
    return quick(this.lidPose) || this.items.some((item) => quick(item.print.pose));
  }

  private draw(moving: boolean, fast: boolean) {
    this.placeCamera();
    this.lid.position.copy(this.lidPose.position);
    this.lid.quaternion.copy(this.lidPose.rotation);
    this.items.forEach(({ print }) => print.sync());

    const level = this.shadeLevel.value;
    this.shade.visible = level > 0.002;
    this.shade.material.opacity = level;
    if (this.state.viewing !== null) {
      const { position } = this.items[this.state.viewing].print.pose;
      this.shade.position.z = -this.camera.position.distanceTo(position) - 10;
    }

    if (!moving) this.stillCount++;
    // Fast frames keep one fixed set of light samples, so shadows do not flicker.
    const n = fast ? 0 : ++this.sample;
    this.history = fast ? 1 : moving ? Math.min(this.history + 1, GENTLE_HISTORY) : this.history + 1;
    this.lighting.sample(n);
    // Sub-pixel shifts smooth every edge as still frames are averaged.
    if (n) {
      const jx = ((n * 0.7548777) % 1) - 0.5, jy = ((n * 0.5698403) % 1) - 0.5;
      this.camera.setViewOffset(this.width, this.height, jx / 2, jy / 2, this.width, this.height);
    } else this.camera.clearViewOffset();
    const gentle = moving && !fast;
    let area: THREE.Vector4 | null = null;
    if (gentle) {
      BOUNDS.makeEmpty();
      for (const { print } of this.items) {
        const still = print.pose.resting && print.curl.resting;
        if (still) print.mesh.layers.disable(MOVING);
        else {
          print.mesh.layers.enable(MOVING);
          BOUNDS.expandByObject(print.mesh);
        }
      }
      const lidMoving = !this.lidPose.resting;
      this.lid.traverse((node) => (lidMoving ? node.layers.enable(MOVING) : node.layers.disable(MOVING)));
      if (lidMoving) BOUNDS.expandByObject(this.lid);
      area = this.screenArea(this.wasGentle);
    }
    this.wasGentle = gentle;
    this.accumulator.render(this.scene, this.camera, 1 / this.history, fast ? this.motionDetail : 1, gentle ? MOVING : null, area);
  }

  /* -------------------------------- Pointer ------------------------------- */

  private cast(event: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(
      new THREE.Vector2(((event.clientX - r.left) / r.width) * 2 - 1, 1 - ((event.clientY - r.top) / r.height) * 2), this.camera,
    );
  }

  private pick(): { item?: Item; lid?: boolean } {
    const hit = this.ray.intersectObjects([this.lid, this.base, ...this.items.map((i) => i.print.group)], true)[0];
    if (!hit) return {};
    const print = hit.object.userData.print as Print | undefined;
    if (print) return { item: this.items[print.index] };
    let node: THREE.Object3D | null = hit.object;
    while (node && node !== this.lid) node = node.parent;
    return { lid: Boolean(node) || !this.state.open };
  }

  private onTable(height: number) {
    const { origin, direction } = this.ray.ray;
    const t = (height - origin.y) / direction.y;
    return { x: origin.x + direction.x * t, z: origin.z + direction.z * t };
  }

  private readonly onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    this.cast(event);
    const { viewing, open } = this.state;
    if (viewing !== null) {
      const hit = this.ray.intersectObject(this.items[viewing].print.group, true).length > 0;
      if (hit) this.turn();
      else this.look(null);
      return;
    }
    const { item, lid } = this.pick();
    if (!open) {
      if (lid || item) this.open();
      return;
    }
    if (item && item.passage === "none" && item.delay <= 0) {
      const point = this.onTable(item.print.pose.position.y);
      this.drag = {
        item, moved: false, startX: event.clientX, startY: event.clientY,
        dx: item.print.pose.position.x - point.x, dz: item.print.pose.position.z - point.z,
      };
      this.canvas.setPointerCapture(event.pointerId);
    } else if (lid) this.close();
  };

  private readonly onPointerMove = (event: PointerEvent) => {
    this.cast(event);
    const { viewing, open } = this.state;
    if (this.drag) {
      const { drag } = this;
      if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6) return;
      const { pose } = drag.item.print;
      if (!drag.moved) {
        drag.moved = true;
        drag.item.order = ++this.topOrder;
        this.canvas.style.cursor = "grabbing";
        this.update({ hovered: null });
      }
      const height = BOX.height + 2;
      const point = this.onTable(height);
      const { open: area } = this.layout;
      const x = THREE.MathUtils.clamp(point.x + drag.dx, area.x - area.width / 2 + 4, area.x + area.width / 2 - 4);
      const z = THREE.MathUtils.clamp(point.z + drag.dz, area.z - area.depth / 2 + 3, area.z + area.depth / 2 - 3);
      // A sheet held by one edge trails behind the hand.
      const pull = new THREE.Vector3(z - pose.position.z, 0, -(x - pose.position.x)).multiplyScalar(0.03).clampLength(0, 0.2);
      const lean = new THREE.Quaternion().setFromAxisAngle(pull.lengthSq() > 1e-8 ? pull.clone().normalize() : UP, -pull.length());
      pose.stiffness = 17;
      pose.damping = 0.8;
      pose.targetPosition.set(x, height, z);
      pose.targetRotation.setFromAxisAngle(UP, rad(drag.item.spot.rot)).multiply(FLAT).premultiply(lean);
      this.wake();
      return;
    }
    if (event.pointerType === "touch") return;
    if (viewing !== null) {
      const r = this.canvas.getBoundingClientRect();
      this.tilt.y.target = ((event.clientX - r.left) / r.width - 0.5) * 0.3;
      this.tilt.x.target = ((event.clientY - r.top) / r.height - 0.5) * 0.2;
      this.canvas.style.cursor = "pointer";
      this.wake();
      return;
    }
    const { item, lid } = this.pick();
    this.canvas.style.cursor = (open ? item || lid : lid || item) ? (item && open ? "grab" : "pointer") : "";
    if (open) this.hover(item ? item.print.index : null);
    else if (this.lidHover !== Boolean(lid || item)) {
      this.lidHover = Boolean(lid || item);
      this.wake();
    }
  };

  private readonly onPointerUp = (event: PointerEvent) => {
    const { drag } = this;
    if (!drag) return;
    this.drag = null;
    this.canvas.style.cursor = "";
    if (!drag.moved) {
      if (event.type === "pointerup") this.look(drag.item.print.index);
      return;
    }
    this.drop(drag.item);
    this.wake();
  };

  private readonly onPointerLeave = () => {
    this.lidHover = false;
    this.tilt.x.target = this.tilt.y.target = 0;
    this.hover(null);
    this.wake();
  };

  /** Lands on the table, or back in the box. Never half through a wall. */
  private drop(item: Item) {
    const { pose, width, height } = item.print;
    const { box, lid } = this.layout;
    const x = pose.targetPosition.x, z = pose.targetPosition.z;
    if (Math.hypot(x - box.x, z - box.z) < 5.5) {
      item.place = "box";
      item.passage = "entering";
      return;
    }
    item.place = "table";
    const spot = { x, z, rot: item.spot.rot, w: width + 0.4, d: height + 0.4 };
    for (let i = 0; i < 4; i++) {
      for (const solid of [{ ...box, w: BOX.width, d: BOX.depth }, { ...lid, w: LID.width, d: LID.depth }]) {
        const push = separate(spot, solid);
        if (push) {
          spot.x += push[0];
          spot.z += push[1];
        }
      }
    }
    item.spot = { x: spot.x, z: spot.z, rot: spot.rot };
  }

  dispose() {
    cancelAnimationFrame(this.frameRequest);
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas.removeEventListener("pointermove", this.onPointerMove);
    this.canvas.removeEventListener("pointerup", this.onPointerUp);
    this.canvas.removeEventListener("pointercancel", this.onPointerUp);
    this.canvas.removeEventListener("pointerleave", this.onPointerLeave);
    this.items.forEach(({ print }) => print.dispose());
    this.scene.traverse((node) => {
      if (node instanceof THREE.Mesh) node.geometry.dispose();
    });
    this.lighting.dispose();
    this.room.dispose();
    this.tag.dispose();
    this.lid.userData.dispose?.();
    this.materials.dispose();
    this.accumulator.dispose();
    this.renderer.dispose();
  }
}
