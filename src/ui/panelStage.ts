import Phaser from "phaser";
import { warmWork } from "../fx";
import { dice } from "../fxPad";
import { readableCanvas } from "../pixelart";
import { calm, type OwnFx, type OwnPlay, playOwn, soft } from "./fxKit";
import { panelFrame } from "./panelFrame";

// What moves in every panel under its words: the light that follows the picked
// row, the panel's coming and going, and what flies across it (coins to the
// purse, materials to the anvil). How the frame, the ground and the picked
// row's band look is panelFrame.ts's.
//
//   private stage = new PanelStage(scene, this.panel, { dim: this.dim, band: pickBand(...) });
//   open():  stage.open();   close(): stage.close();
//   Z:       stage.pick() or stage.refuse();
//
// All of it lies between the fill (151) and the words and icons (152), so no
// line is ever covered or moved; the words' own places are the panels' alone.
// One set of objects a panel, made the first time it opens (a scene entered
// and its panels left shut pays nothing) and used again: the row's light is
// the same three pictures sent to the next row, so running down a list never
// piles anything up. It runs on the scene's POST_UPDATE while the panel is up
// and is off it otherwise.

/** Where the pieces lie between a panel's fill and its words. */
export const STAGE_DEPTH = { sheen: 151.1, row: 151.22, flash: 151.3, piece: 151.6, flight: 151.7 } as const;

const TEX = { rule: "panel-rule", bar: "panel-bar", band: "panel-band", glow: "panel-glow" } as const;

// over the band of a row turned down: DIM_TEXT (a row sold out or locked is
// picked too) stays over 4.5:1 on it, as on the band
const ROW_RED = 0x38081c;

const OPEN_MS = 190;
const CLOSE_MS = 130;
const SHEEN_MS = 340;
const REFUSE_MS = 320;
const PICK_MS = 260;
// the light brightens as it sets off and settles
const STIR_MS = 420;
// the row's light: the share of the way it goes in 16ms, its leading edge ahead of the other
const LEAD = 0.42;
const TRAIL = 0.24;

const GOLD = 0xffd166;
const RED = 0xff5a5a;

/** The pieces a flight or a drift carries, a texture each (made here on first use). */
export type Mote = "spark" | "coin" | "puff";
const MOTES: Record<Mote, string> = { spark: "panel-mote", coin: "panel-coin", puff: "panel-puff" };
const MOST_MOTES = 40;

function paint(scene: Phaser.Scene, key: string, w: number, h: number, at: (x: number, y: number) => [number, number]): void {
  if (scene.textures.exists(key)) return;
  const canvas = readableCanvas(w, h);
  const ctx = canvas.getContext("2d");
  const img = new ImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [color, a] = at(x, y);
      img.data.set([color >> 16, (color >> 8) & 255, color & 255, Math.round(255 * Math.max(0, Math.min(1, a)))], (y * w + x) * 4);
    }
  ctx?.putImageData(img, 0, 0);
  scene.textures.addCanvas(key, canvas);
}

const mix = (a: number, b: number, t: number): number => {
  const c = (s: number): number => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return (c(16) << 16) | (c(8) << 8) | c(0);
};

// a coin's face, edge on and between: 9 cells high
const COIN = ["..+++..", ".+###o.", "+##+##o", "+#+##oo", "+#+##oo", "+#+##oo", "+##+##o", ".+###o.", "..ooo.."];
const COIN_INK: Record<string, number> = { "+": 0xfff0a8, "#": 0xf5b92c, o: 0xa8650f };

// a texture a step, so they can be made between frames before a panel opens
function* makeTextures(scene: Phaser.Scene): Generator<void> {
  // strong at the left and gone at the right: the row's light and its lines
  paint(scene, TEX.rule, 96, 1, (x) => [0xffffff, (1 - x / 96) ** 1.35]);
  yield;
  // strong in the middle, gone at both ends
  paint(scene, TEX.bar, 64, 1, (x) => [0xffffff, Math.sin(((x + 0.5) / 64) * Math.PI) ** 1.5]);
  yield;
  paint(scene, TEX.band, 1, 48, (_, y) => [0xffffff, Math.sin(((y + 0.5) / 48) * Math.PI) ** 2]);
  yield;
  paint(scene, TEX.glow, 40, 40, (x, y) => {
    const d = Math.hypot(x - 19.5, y - 19.5) / 19.5;
    return [0xffffff, d >= 1 ? 0 : (1 - d) ** 1.7];
  });
  yield;
  paint(scene, MOTES.spark, 7, 7, (x, y) => {
    const d = Math.abs(x - 3) + Math.abs(y - 3);
    return [0xffffff, d === 0 ? 1 : d === 1 ? 0.9 : d === 2 ? 0.4 : d === 3 ? 0.14 : 0];
  });
  yield;
  // smoke and steam: round, lit from above
  paint(scene, MOTES.puff, 11, 11, (x, y) => {
    const d = Math.hypot(x - 5, y - 5);
    return [y < 5 ? 0xffffff : 0xc8cde6, d > 5.2 ? 0 : d > 4.2 ? 0.45 : 0.8];
  });
  yield;
  // four frames of a coin turning: its face squeezed to an edge and back
  paint(scene, MOTES.coin, 36, 9, (x, y) => {
    const f = Math.floor(x / 9);
    const half = [3.5, 2.5, 1, 2.5][f];
    const dx = (x % 9) - 4;
    if (Math.abs(dx) > half) return [0, 0];
    const c = COIN[y][Math.round((dx / half) * 3) + 3] ?? ".";
    return [COIN_INK[c] ?? 0, c === "." ? 0 : 1];
  });
  const coin = scene.textures.get(MOTES.coin);
  if (coin.has("3")) return;
  for (let f = 0; f < 4; f++) coin.add(f, 0, f * 9, 0, 9, 9);
}

interface Flight {
  img: Phaser.GameObjects.Image;
  wake: Phaser.GameObjects.Image;
  t: number;
  ms: number;
  from: readonly [number, number];
  bend: readonly [number, number];
  to: readonly [number, number];
  spin: boolean;
}
interface Pulse {
  img: Phaser.GameObjects.Image;
  t: number;
  ms: number;
  alpha: number;
}

export interface FlowOptions {
  /** how many pieces, 8 */
  n?: number;
  mote?: Mote;
  /** the sparks' colours, by turns */
  tints?: readonly number[];
  /** one piece's trip, 420 */
  ms?: number;
  /** from the first to the last piece's start, 160 */
  spread?: number;
  /** as the first piece lands (at once with less motion asked for) */
  landed?: () => void;
}

/** Motes that rise and fade over and over: embers, steam, pollen. */
export interface DriftOptions {
  n?: number;
  tints?: readonly number[];
  /** one mote's life, 1800 */
  ms?: number;
  /** how far it goes up in it (down if under 0), 60 */
  rise?: number;
  sway?: number;
  size?: number;
  alpha?: number;
  /** puffs grow as they go */
  mote?: "spark" | "puff";
}
interface Drift {
  box: { x: number; y: number; w: number; h: number };
  how: Required<DriftOptions>;
  imgs: Phaser.GameObjects.Image[];
}

export interface StageParts {
  /** what darkens the map behind the panel: it fades in */
  dim?: Phaser.GameObjects.Rectangle;
  /** the picked row's band (panelFrame.ts pickBand): the light goes where it is */
  band?: Phaser.GameObjects.Rectangle;
  /** a panel in one container (the quest log, the name entry): its pieces go in there, over `after` */
  inside?: { box: Phaser.GameObjects.Container; after: Phaser.GameObjects.GameObject };
}

// the scenes that have the textures in their queue: a scene makes a dozen panels
const warming = new WeakSet<Phaser.Scene>();

export class PanelStage {
  private readonly scene: Phaser.Scene;
  private readonly panel: Phaser.GameObjects.Rectangle;
  private readonly dim: StageParts["dim"];
  private readonly band: StageParts["band"];
  private readonly inside: StageParts["inside"];
  // the panel's box, read once: its own scale is moved on opening
  private readonly at: { l: number; t: number; r: number; b: number; x: number; y: number; w: number; h: number };

  private made = false;
  private up = false;
  private still = false;
  private strength = 1;
  private ms = 0;

  private sheen!: Phaser.GameObjects.Image;
  private red!: Phaser.GameObjects.Image;
  private rules: Phaser.GameObjects.Image[] = [];
  private lamp!: Phaser.GameObjects.Image;
  private gleams: Phaser.GameObjects.Image[] = [];
  private ghost!: Phaser.GameObjects.Rectangle;
  private ghostMs = CLOSE_MS;

  // the row's light where it is, and where it is going
  private lit: { x: number; top: number; bottom: number; w: number } | undefined;
  private aim: { x: number; top: number; bottom: number; w: number } | undefined;
  private refuseMs = REFUSE_MS;
  private pickMs = PICK_MS;
  private stirMs = STIR_MS;
  private sheenMs = SHEEN_MS;
  private sheenWay: "down" | "left" | "right" = "down";

  private flights: Flight[] = [];
  private spareMotes: Phaser.GameObjects.Image[] = [];
  private motes = 0;
  private flown = 0;
  private pulses: Pulse[] = [];
  private sparePulses: Phaser.GameObjects.Image[] = [];
  private timers: Array<{ ms: number; fn: () => void }> = [];
  private loops: Array<{ ms: number; every: number; fn: () => void }> = [];
  private drifts: Drift[] = [];
  private pops: Array<{ img: Phaser.GameObjects.Image; scale: number; t: number }> = [];
  private playing = new Set<Phaser.GameObjects.GameObject>();
  private standing = new Set<Phaser.GameObjects.GameObject>();

  constructor(scene: Phaser.Scene, panel: Phaser.GameObjects.Rectangle, { dim, band, inside }: StageParts = {}) {
    this.scene = scene;
    this.panel = panel;
    this.dim = dim;
    this.band = band;
    this.inside = inside;
    const [w, h] = [panel.width, panel.height];
    const [l, t] = [panel.x - panel.originX * w, panel.y - panel.originY * h];
    this.at = { l, t, r: l + w, b: t + h, x: l + w / 2, y: t + h / 2, w, h };
    if (!scene.textures.exists(MOTES.coin) && !warming.has(scene)) {
      warming.add(scene);
      warmWork(scene, makeTextures(scene), () => {});
    }
    // the objects go with the scene's own; only the listener outlives them
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.up = false;
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.tick, this);
    });
  }

  /** The panel's box: its edges, middle and size. */
  get box(): Readonly<{ l: number; t: number; r: number; b: number; x: number; y: number; w: number; h: number }> {
    return this.at;
  }

  /** Less motion asked for as the panel opened. */
  get resting(): boolean {
    return this.still;
  }

  // --- coming and going -----------------------------------------------------

  open(): void {
    this.make();
    this.still = calm();
    this.strength = soft() ? 0.5 : 1;
    this.up = true;
    this.ms = this.still ? OPEN_MS : 0;
    this.sheenWay = "down";
    this.sheenMs = this.still ? SHEEN_MS : 0;
    this.refuseMs = REFUSE_MS;
    this.pickMs = PICK_MS;
    this.stirMs = STIR_MS;
    this.unlit();
    this.ghostMs = CLOSE_MS;
    this.ghost.setVisible(false);
    this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.tick, this);
    this.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.tick, this);
    this.settle();
  }

  /** The panel is gone at once, as before; its frame draws in and fades over the map behind it. */
  close(): void {
    if (!this.up) return;
    this.up = false;
    this.clear();
    this.loops = [];
    for (const d of this.drifts) for (const img of d.imgs) this.spareMotes.push(img.setVisible(false));
    this.drifts = [];
    for (const o of this.fixed()) o.setVisible(false);
    this.panel.setScale(1);
    this.dim?.setAlpha(1);
    if (this.still || this.inside) {
      this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.tick, this);
      return;
    }
    this.ghostMs = 0;
    this.ghost.setVisible(true).setScale(1).setAlpha(0.6);
  }

  /** Ends what a moment set going (what flies, plays once or waits); the row's light and what stands in the panel stay. */
  clearMoment(): void {
    this.timers = [];
    for (const p of this.pops) p.img.setScale(p.scale);
    this.pops = [];
    for (const f of this.flights) this.freeMotes(f);
    this.flights = [];
    for (const p of this.pulses) this.sparePulses.push(p.img.setVisible(false));
    this.pulses = [];
    for (const o of [...this.playing]) o.destroy();
  }

  private clear(): void {
    this.clearMoment();
    for (const o of [...this.standing]) o.destroy();
  }

  destroy(): void {
    this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.tick, this);
    this.up = false;
    if (!this.made) return;
    this.clear();
    for (const o of [...this.fixed(), this.ghost, ...this.spareMotes, ...this.sparePulses]) o.destroy();
  }

  // --- the picked row -------------------------------------------------------

  // the light's next place is where the band lies
  private follow(): void {
    const { band, aim } = this;
    if (!band) return;
    if (!band.visible) {
      if (aim) this.unlit();
      return;
    }
    const [x, top, w, h] = [band.x, band.y, band.width, band.height];
    if (aim && aim.x === x && aim.top === top && aim.w === w) return;
    const to = { x, top, bottom: top + h, w };
    // to another column or from nowhere, at once: a light crossing the words between would read as a wipe
    if (this.still) this.lit = { ...to };
    else if (!this.lit || Math.abs(this.lit.x - x) > 4) this.lit = { ...to, top: top + h / 2 - 2, bottom: top + h / 2 + 2 };
    if (aim) this.stirMs = 0;
    this.aim = to;
  }

  private unlit(): void {
    this.lit = undefined;
    this.aim = undefined;
    for (const o of [this.red, ...this.rules, this.lamp, ...this.gleams]) o.setVisible(false);
  }

  /** Z was taken: a gleam runs along the row's lines. */
  pick(): void {
    this.pickMs = 0;
    this.refuseMs = REFUSE_MS;
  }

  /** Z was turned down: the row's light goes red and shakes its head. */
  refuse(): void {
    this.refuseMs = 0;
    this.pickMs = PICK_MS;
  }

  /** A page turned or a mode changed: a sheen crosses the panel that way. */
  sweep(way: "left" | "right" | "down"): void {
    if (this.still) return;
    this.sheenWay = way;
    this.sheenMs = 0;
  }

  // --- what a moment is made of ---------------------------------------------

  /** `fn` in `ms`, unless the panel closes or the moment is cut short first. */
  after(ms: number, fn: () => void): void {
    this.timers.push({ ms, fn });
  }

  /** `fn` every `ms` while the panel is up; never with less motion asked for. */
  every(ms: number, fn: () => void): void {
    if (!this.still) this.loops.push({ ms, every: ms, fn });
  }

  /** An icon jumps up a size and settles back. */
  pop(img: Phaser.GameObjects.Image): void {
    if (this.still) return;
    const on = this.pops.find((p) => p.img === img);
    if (on) on.t = 0;
    else this.pops.push({ img, scale: img.scaleX, t: 0 });
  }

  /** Motes that go on rising out of a box (its foot, for a rise) until the panel closes. */
  drift(box: { x: number; y: number; w: number; h: number }, how: DriftOptions = {}): void {
    if (this.still) return;
    const { n = 8, tints = [GOLD], ms = 1800, rise = 60, sway = 4, size = 1, alpha = 0.9, mote = "spark" } = how;
    const texture = MOTES[mote];
    const imgs: Phaser.GameObjects.Image[] = [];
    for (let i = 0; i < n; i++) {
      const img =
        this.spareMotes.pop()?.setTexture(texture) ?? this.place(this.fixedTo(this.scene.add.image(0, 0, texture), STAGE_DEPTH.flight));
      imgs.push(img.setScale(size).setTint(tints[i % tints.length]));
    }
    this.drifts.push({ box, how: { n, tints, ms, rise, sway, size, alpha, mote }, imgs });
  }

  /** An own effect (fxKit.ts) in the panel, under its words; gone with the panel. */
  play(fx: OwnFx, x: number, y: number, how: OwnPlay = {}): Phaser.GameObjects.Sprite {
    return this.hold(playOwn(this.scene, fx, x, y, { scale: 1, depth: STAGE_DEPTH.piece, fixed: true, ...how }), this.playing);
  }

  /** An object that stands in the panel while it is up (an anvil, a pot): gone as it closes. */
  keep<T extends Phaser.GameObjects.GameObject>(o: T): T {
    return this.hold(o, this.standing);
  }

  private hold<T extends Phaser.GameObjects.GameObject>(o: T, by: Set<Phaser.GameObjects.GameObject>): T {
    this.place(o);
    by.add(o);
    o.once(Phaser.GameObjects.Events.DESTROY, () => by.delete(o));
    return o;
  }

  /** A soft bar of light behind a figure that changed, `w` x `h` about (x, y). */
  pulse(x: number, y: number, w: number, h: number, color = GOLD, ms = 620): void {
    if (this.pulses.length >= 12) return;
    const img = this.sparePulses.pop() ?? this.place(this.fixedTo(this.scene.add.image(0, 0, TEX.bar), STAGE_DEPTH.flash));
    img
      .setPosition(x, y)
      .setScale(w / 64, h)
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setVisible(true);
    this.pulses.push({ img, t: 0, ms, alpha: 0.5 * this.strength });
  }

  /** Pieces from one place in the panel to another, out in a fan and drawn in at the end. */
  flow(from: readonly [number, number], to: readonly [number, number], how: FlowOptions = {}): void {
    const { n = 8, mote = "spark", tints = [GOLD], ms = 420, spread = 160, landed } = how;
    if (this.still) {
      landed?.();
      return;
    }
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const far = Math.hypot(dx, dy) || 1;
    for (let i = 0; i < n; i++) {
      const pair = this.takeMotes(MOTES[mote]);
      if (!pair) break;
      const k = this.flown++;
      const [side, ahead] = [(dice(k) - 0.5) * Math.min(150, far * 0.5), 0.12 + dice(k, 1) * 0.2];
      const tint = mote === "coin" ? 0xffffff : tints[i % tints.length];
      const size = mote === "coin" ? 1 : dice(k, 2) < 0.35 ? 2 : 1;
      for (const img of pair) img.setTint(tint).setScale(size);
      this.flights.push({
        img: pair[0],
        wake: pair[1],
        t: -(spread * i) / Math.max(1, n - 1),
        ms: ms * (0.9 + dice(k, 3) * 0.2),
        from: [from[0] + (dice(k, 4) - 0.5) * 10, from[1] + (dice(k, 5) - 0.5) * 10],
        bend: [from[0] + dx * ahead - (dy / far) * side, from[1] + dy * ahead + (dx / far) * side],
        to,
        spin: mote === "coin",
      });
    }
    if (landed) this.after(ms, landed);
  }

  // --- inside ---------------------------------------------------------------

  private fixedTo<T extends Phaser.GameObjects.Image>(o: T, depth: number): T {
    o.setScrollFactor(0).setDepth(depth).setVisible(false);
    return o;
  }

  // in a container the list is the depth: over its fill and what is already on it, under its first word
  private place<T>(piece: T): T {
    if (!this.inside) return piece;
    const { box, after } = this.inside;
    const o = piece as unknown as Phaser.GameObjects.GameObject;
    let at = box.getIndex(after) + 1;
    while (at < box.list.length && this.placed.has(box.list[at])) at++;
    box.addAt(o, at);
    this.placed.add(o);
    return piece;
  }
  private readonly placed = new WeakSet<Phaser.GameObjects.GameObject>();

  private make(): void {
    if (this.made) return;
    this.made = true;
    const { scene, at } = this;
    for (const _ of makeTextures(scene));
    const put = <T extends Phaser.GameObjects.Image>(o: T, depth: number): T => this.place(this.fixedTo(o, depth));
    this.sheen = put(scene.add.image(0, 0, TEX.band), STAGE_DEPTH.sheen)
      .setTint(0x8fa0ff)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.red = put(scene.add.image(0, 0, TEX.rule), STAGE_DEPTH.row)
      .setOrigin(0, 0)
      .setTint(ROW_RED);
    this.lamp = put(scene.add.image(0, 0, TEX.glow), STAGE_DEPTH.row).setBlendMode(Phaser.BlendModes.ADD);
    for (let i = 0; i < 2; i++) this.rules.push(put(scene.add.image(0, 0, TEX.rule), STAGE_DEPTH.row).setOrigin(0, 0));
    for (let i = 0; i < 2; i++)
      this.gleams.push(
        put(scene.add.image(0, 0, TEX.bar), STAGE_DEPTH.flash)
          .setOrigin(0.5, 0)
          .setBlendMode(Phaser.BlendModes.ADD),
      );
    this.ghost = panelFrame(scene.add.rectangle(at.x, at.y, at.w, at.h, 0x0b0b2b, 0.7))
      .setScrollFactor(0)
      .setDepth(150)
      .setVisible(false);
  }

  private fixed(): Array<Phaser.GameObjects.Image> {
    return [this.sheen, this.red, ...this.rules, this.lamp, ...this.gleams];
  }

  // the panel's own box this far (0..1) into its opening
  private settle(): void {
    const t = Math.min(1, this.ms / OPEN_MS);
    // out past its size by a hair and back: 14px a side at most, less than the 20 every line keeps from the edge
    const back = 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
    const s = 0.976 + 0.024 * back;
    this.panel.setScale(s);
    this.dim?.setAlpha(Math.min(1, 0.35 + t * 1.3));
  }

  private takeMotes(texture: string): [Phaser.GameObjects.Image, Phaser.GameObjects.Image] | undefined {
    const one = (): Phaser.GameObjects.Image | undefined => {
      const spare = this.spareMotes.pop();
      if (spare) return spare.setTexture(texture, texture === MOTES.coin ? 0 : undefined);
      if (this.motes >= MOST_MOTES * 2) return undefined;
      this.motes++;
      return this.place(this.fixedTo(this.scene.add.image(0, 0, texture, texture === MOTES.coin ? 0 : undefined), STAGE_DEPTH.flight));
    };
    const [a, b] = [one(), one()];
    if (a && b) return [a, b];
    if (a) this.spareMotes.push(a);
    return undefined;
  }

  private freeMotes(f: Flight): void {
    this.spareMotes.push(f.img.setVisible(false), f.wake.setVisible(false));
  }

  private tick(_time: number, delta: number): void {
    if (!this.up) {
      this.ghostMs += delta;
      const t = Math.min(1, this.ghostMs / CLOSE_MS);
      this.ghost.setScale(1 - 0.03 * t).setAlpha(0.6 * (1 - t));
      if (t < 1) return;
      this.ghost.setVisible(false);
      this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.tick, this);
      return;
    }
    const opening = this.ms < OPEN_MS;
    this.ms += delta;
    if (opening) this.settle();
    this.runSheen(delta);
    this.runRow(delta);
    this.runPulses(delta);
    this.runFlights(delta);
    this.runDrifts();
    this.runPops(delta);
    for (const l of this.loops) {
      l.ms -= delta;
      if (l.ms > 0) continue;
      l.ms = l.every;
      l.fn();
    }
    if (this.timers.length) {
      for (const t of this.timers) t.ms -= delta;
      const due = this.timers.filter((t) => t.ms <= 0);
      this.timers = this.timers.filter((t) => t.ms > 0);
      for (const t of due) t.fn();
    }
  }

  private runSheen(delta: number): void {
    if (this.sheenMs >= SHEEN_MS) return;
    this.sheenMs += delta;
    const t = Math.min(1, this.sheenMs / SHEEN_MS);
    const { l, r, t: top, b, x, y, w, h } = this.at;
    const [thick, ease] = [150, 1 - (1 - t) ** 2];
    // kept to the panel's own box: it grows out of one edge and into the other
    const span = (from: number, to: number): [number, number] => {
      const mid = from - thick / 2 + (to - from + thick) * ease;
      const [a, z] = [Math.max(from, mid - thick / 2), Math.min(to, mid + thick / 2)];
      return [(a + z) / 2, Math.max(0, z - a)];
    };
    if (this.sheenWay === "down") {
      const [at, long] = span(top + 2, b - 2);
      this.sheen
        .setRotation(0)
        .setPosition(x, at)
        .setScale(w - 4, long / 48);
    } else {
      const [at, long] = span(l + 2, r - 2);
      this.sheen
        .setRotation(Math.PI / 2)
        .setPosition(this.sheenWay === "right" ? at : l + r - at, y)
        .setScale(h - 4, long / 48);
    }
    this.sheen.setVisible(t < 1).setAlpha(0.1 * this.strength * (1 - t * 0.6));
  }

  private runRow(delta: number): void {
    this.follow();
    const { lit, aim } = this;
    if (!lit || !aim) return;
    const near = (from: number, to: number, share: number): number => {
      const at = from + (to - from) * (1 - (1 - share) ** (delta / 16.7));
      return Math.abs(to - at) < 0.5 ? to : at;
    };
    const down = aim.top > lit.top;
    lit.top = near(lit.top, aim.top, down ? TRAIL : LEAD);
    lit.bottom = near(lit.bottom, aim.bottom, down ? LEAD : TRAIL);
    lit.w = aim.w;
    this.refuseMs = Math.min(REFUSE_MS, this.refuseMs + delta);
    this.pickMs = Math.min(PICK_MS, this.pickMs + delta);
    this.stirMs = Math.min(STIR_MS, this.stirMs + delta);
    const no = 1 - this.refuseMs / REFUSE_MS;
    // a row picked, or just come to
    const yes = Math.max(1 - this.pickMs / PICK_MS, this.still ? 0 : 0.8 * (1 - this.stirMs / STIR_MS) ** 2);
    const shake = this.still ? 0 : Math.round(Math.sin(this.refuseMs / 24) * 6 * no * no);
    const [x, top, bottom] = [Math.round(lit.x) + shake, Math.round(lit.top), Math.round(lit.bottom)];
    const h = Math.max(4, bottom - top);
    const line = no > 0 ? mix(GOLD, RED, Math.min(1, no * 1.6)) : GOLD;
    this.red
      .setVisible(no > 0)
      .setPosition(x, top)
      .setScale(lit.w / 96, h)
      .setAlpha(no * this.strength);
    this.rules.forEach((r, i) => {
      r.setVisible(true)
        .setPosition(x, i ? bottom - 2 : top)
        .setScale((lit.w * 0.8) / 96, 2)
        .setTint(line)
        .setAlpha(0.3 + 0.55 * Math.max(no, yes));
    });
    const breath = this.still ? 0 : Math.sin(this.ms / 520) * 0.05;
    this.lamp
      .setVisible(true)
      .setPosition(x + 14, (top + bottom) / 2)
      .setScale(1.6, Math.max(1, (h + 14) / 40))
      .setTint(line)
      .setAlpha((0.2 + breath + 0.2 * Math.max(no, yes)) * (0.5 + 0.5 * this.strength));
    // the gleam's head runs the lines' length and is gone at their end
    const run = this.pickMs / PICK_MS;
    this.gleams.forEach((g, i) => {
      g.setVisible(run < 1 && !this.still);
      if (run >= 1) return;
      const long = 90;
      const mid = x + long / 2 + (lit.w * 0.8 - long) * (1 - (1 - run) ** 2);
      g.setPosition(mid, i ? bottom - 2 : top)
        .setScale(long / 64, 2)
        .setAlpha(this.strength * (1 - run * run));
    });
  }

  private runPulses(delta: number): void {
    for (const p of this.pulses) {
      p.t += delta;
      const t = p.t / p.ms;
      p.img.setAlpha(p.alpha * (t < 0.12 ? t / 0.12 : (1 - (t - 0.12) / 0.88) ** 1.5));
    }
    if (this.pulses.some((p) => p.t >= p.ms))
      this.pulses = this.pulses.filter((p) => {
        if (p.t < p.ms) return true;
        this.sparePulses.push(p.img.setVisible(false));
        return false;
      });
  }

  private runDrifts(): void {
    for (const { box, how, imgs } of this.drifts)
      imgs.forEach((img, i) => {
        const life = this.ms / (how.ms * (0.7 + dice(i, 7) * 0.6)) + dice(i, 8);
        const [turn, k] = [Math.floor(life), life % 1];
        // another place each time round, the same for the same turn
        const at = i + turn * 53;
        img
          .setVisible(true)
          .setPosition(
            Math.round(box.x + dice(at, 9) * box.w + Math.sin(k * 5 + i) * how.sway),
            Math.round(box.y + dice(at, 10) * box.h - how.rise * k),
          )
          .setAlpha(how.alpha * Math.sin(Math.PI * k) ** 0.8);
        if (how.mote === "puff") img.setScale(how.size * (0.5 + 0.8 * k));
      });
  }

  private runPops(delta: number): void {
    if (!this.pops.length) return;
    for (const p of this.pops) {
      p.t += delta;
      const t = Math.min(1, p.t / 260);
      p.img.setScale(p.scale * (1 + 0.32 * Math.sin(Math.PI * t) * (1 - t * 0.4)));
      if (t >= 1) p.img.setScale(p.scale);
    }
    this.pops = this.pops.filter((p) => p.t < 260);
  }

  private runFlights(delta: number): void {
    if (!this.flights.length) return;
    for (const f of this.flights) {
      f.t += delta;
      if (f.t < 0) continue;
      const t = Math.min(1, f.t / f.ms);
      // quick out, a hang, then drawn in
      const along = (u: number): [number, number] => {
        const e = u * u * (3 - 2 * u) * 0.55 + u ** 3 * 0.45;
        const at = (i: 0 | 1): number => (1 - e) ** 2 * f.from[i] + 2 * (1 - e) * e * f.bend[i] + e * e * f.to[i];
        return [Math.round(at(0)), Math.round(at(1))];
      };
      const alpha = Math.min(1, t * 8);
      f.img
        .setVisible(true)
        .setPosition(...along(t))
        .setAlpha(alpha);
      f.wake
        .setVisible(true)
        .setPosition(...along(Math.max(0, t - 0.07)))
        .setAlpha(alpha * 0.35);
      if (f.spin) {
        const turn = Math.floor(f.t / 45) % 4;
        f.img.setFrame(turn);
        f.wake.setFrame(turn);
      }
    }
    if (this.flights.some((f) => f.t >= f.ms))
      this.flights = this.flights.filter((f) => {
        if (f.t < f.ms) return true;
        this.freeMotes(f);
        return false;
      });
  }
}
