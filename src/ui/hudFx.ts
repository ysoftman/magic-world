import type Phaser from "phaser";
import { GAME_WIDTH } from "../config";
import { dice, type Pad, rampAt } from "../fxPad";
import { ART_PX, readableCanvas } from "../pixelart";
import { calm, FxPool, type OwnFx, soft, warmOwn } from "./fxKit";
import { FRAME_LINE } from "./panelFrame";

// What moves on the status HUD (StatusHud.ts), all of it this game's own
// drawing: the bar's carved ground, the gauges' fills and what trails them,
// the coins of a gain, a level's burst, the glints under a line that changed.
// Everything is fixed to the screen, on its 2px cells, and lies between the
// HUD's ground (110) and its words (111): a word is never under light.
// Nothing here runs while no value changes, but the low HP heartbeat and the
// EXP bar's glint near a level.

const GOLD = [0x7a4a08, 0xd97706, 0xfbbf24, 0xfde68a, 0xfffbeb] as const;

/** `t` 0..1, fast first */
export const easeOut = (t: number): number => 1 - (1 - t) ** 3;
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** `v` on the screen's 2px cells */
export const snap = (v: number): number => Math.round(v / ART_PX) * ART_PX;

/**
 * Cells drawn afresh each frame while a play on it runs; hidden, and free,
 * the rest of the time. `step` is its owner's to call, once a frame.
 */
export class LiveCells {
  private readonly g: Phaser.GameObjects.Graphics;
  private plays: { at: number; ms: number; key?: string; draw: (g: Phaser.GameObjects.Graphics, t: number) => void }[] = [];

  constructor(scene: Phaser.Scene, depth: number) {
    this.g = scene.add.graphics().setScrollFactor(0).setDepth(depth).setVisible(false);
  }

  /** Its Graphics, for a container to take in. */
  get layer(): Phaser.GameObjects.Graphics {
    return this.g;
  }

  /** `draw(g, t)`, t 0..1 over `ms`, after `wait`; one of the same `key` still going is dropped for it. */
  play(ms: number, draw: (g: Phaser.GameObjects.Graphics, t: number) => void, key?: string, wait = 0): void {
    if (key) this.plays = this.plays.filter((p) => p.key !== key);
    this.plays.push({ at: -wait, ms, key, draw });
  }

  step(dt: number): void {
    if (this.plays.length === 0) return;
    this.g.clear();
    this.plays = this.plays.filter((p) => {
      p.at += dt;
      if (p.at >= p.ms) return false;
      if (p.at >= 0) p.draw(this.g, p.at / p.ms);
      return true;
    });
    this.g.setVisible(this.plays.length > 0);
  }

  clear(): void {
    this.plays = [];
    this.g.clear().setVisible(false);
  }

  destroy(): void {
    this.g.destroy();
  }
}

// ---- the ground ----

const BEZEL_KEY = "hud-bezel";
// the panels' second gold, inside their FRAME_LINE
const TRIM = 0xb07d36;
/** how far the bar's shadow reaches onto the map under it */
const SHADOW = [0.34, 0.2, 0.1, 0.05];

/** A gauge's groove: the fill's own box, the carved edge a cell out from it. */
export interface Groove {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * The HUD's ground as one picture, over the plain opaque rectangle the panels
 * and the audit know it by: the panels' two golds round it, a ground that
 * darkens to the covers' #0b0b2b by row 2 (so hudRow2Cover meets it without a
 * seam), the gauges' grooves, a studded rule between the hero's half and the
 * world's, and its shadow on the map. Baked once for the game at a texel a
 * cell.
 */
export function hudBezel(scene: Phaser.Scene, height: number, ruleX: number, grooves: readonly Groove[]): Phaser.GameObjects.Image {
  if (!scene.textures.exists(BEZEL_KEY)) {
    const canvas = readableCanvas(GAME_WIDTH / ART_PX, height / ART_PX + SHADOW.length);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const W = canvas.width;
      const H = height / ART_PX;
      const cell = (color: number, x: number, y: number, w: number, h: number, a = 1): void => {
        ctx.fillStyle = `rgba(${color >> 16},${(color >> 8) & 255},${color & 255},${a})`;
        ctx.fillRect(x, y, w, h);
      };
      cell(0x0b0b2b, 0, 0, W, H);
      // four shades down to row 14 (y 28), a row of checks where two meet
      const shades = [0x1b1b48, 0x161640, 0x111136, 0x0e0e30];
      shades.forEach((color, i) => {
        const top = 2 + i * 4;
        cell(color, 0, top, W, 3);
        for (let x = i % 2; x < W; x += 2) cell(color, x, top + 3, 1, 1);
        for (let x = (i + 1) % 2; x < W; x += 2) cell(shades[i + 1] ?? 0x0b0b2b, x, top + 3, 1, 1);
      });
      cell(FRAME_LINE, 0, 0, W, 1);
      cell(TRIM, 0, 1, W, 1);
      for (const g of grooves) {
        for (const [x, y, w, h, color] of grooveCells(g)) cell(color, x / ART_PX, y / ART_PX, w / ART_PX, h / ART_PX);
      }
      const mid = Math.round(ruleX / ART_PX);
      cell(0x05051c, mid - 1, 6, 1, H - 12);
      cell(0x34346a, mid, 6, 1, H - 12);
      const stud = (cx: number, cy: number): void => {
        [1, 2, 3, 2, 1].forEach((half, dy) => {
          cell(0x1a1028, cx - half, cy + dy - 2, half * 2, 1);
          if (half > 1) cell(dy < 2 ? FRAME_LINE : dy > 2 ? 0x6b4119 : TRIM, cx - half + 1, cy + dy - 2, half * 2 - 2, 1);
        });
      };
      // the sides and the foot in the panels' two golds, lit as theirs are:
      // the bright one outside at the left, inside at the right and the foot
      cell(FRAME_LINE, 0, 1, 1, H - 1);
      cell(TRIM, 1, 1, 1, H - 2);
      cell(TRIM, W - 1, 1, 1, H - 1);
      cell(FRAME_LINE, W - 2, 2, 1, H - 3);
      cell(FRAME_LINE, 1, H - 2, W - 2, 1);
      cell(TRIM, 0, H - 1, W, 1);
      stud(mid, 6);
      stud(mid, H - 6);
      SHADOW.forEach((a, i) => {
        cell(0x000010, 0, H + i, W, 1, a);
      });
    }
    scene.textures.addCanvas(BEZEL_KEY, canvas);
  }
  return scene.add.image(0, 0, BEZEL_KEY).setOrigin(0).setScale(ART_PX).setScrollFactor(0).setDepth(110.1);
}

// ---- the gauges ----

/** light, body and shade of a fill, and what it leaves behind as it falls */
export interface GaugeLook {
  fill: readonly [number, number, number];
  ghost: number;
  /** its fill below a quarter, when it also beats */
  low?: readonly [number, number, number];
}
export const HP_LOOK: GaugeLook = {
  fill: [0xa7f3c0, 0x4ade80, 0x1f9d55],
  ghost: 0xffe4e6,
  low: [0xfca5a5, 0xef4444, 0xa11d1d],
};
export const MP_LOOK: GaugeLook = { fill: [0xbcdcff, 0x60a5fa, 0x2f6fd0], ghost: 0xe0e7ff };
export const EXP_LOOK: GaugeLook = { fill: [0xfdeaa0, 0xfbbf24, 0xc27a0a], ghost: 0xfffbeb };

/** A groove cut into its ground: dark over it, light caught under it, the corners left out. [x, y, w, h, colour] in px. */
export const grooveCells = ({ x, y, w, h }: Groove): [number, number, number, number, number][] => [
  [x, y - ART_PX, w, ART_PX, 0x04041a],
  [x - ART_PX, y, ART_PX, h, 0x04041a],
  [x, y + h, w, ART_PX, 0x3d3d74],
  [x + w, y, ART_PX, h, 0x3d3d74],
  [x, y, w, h, 0x2a2a4a],
  [x, y, w, ART_PX, 0x1d1d38],
];

/** A bar's fill, `w` px of `box` from its left: a cell of light over it, one of shade under it. */
export function drawFill(g: Phaser.GameObjects.Graphics, { x, y, h }: Groove, w: number, [light, body, shade]: GaugeLook["fill"]): void {
  if (w <= 0) return;
  g.fillStyle(body, 1).fillRect(x, y, w, h);
  g.fillStyle(light, 1).fillRect(x, y, w, ART_PX);
  g.fillStyle(shade, 1).fillRect(x, y + h - ART_PX, w, ART_PX);
  // its end a lighter cell, so where it stops shows on a pale and on the groove
  g.fillStyle(light, 1).fillRect(x + w - ART_PX, y, ART_PX, h);
}

/** A bar at rest, groove and all, for a panel's (a volume): the HUD's own move (Gauge). */
export function drawGauge(g: Phaser.GameObjects.Graphics, box: Groove, share: number, look: GaugeLook): void {
  for (const [x, y, w, h, color] of grooveCells(box)) g.fillStyle(color, 1).fillRect(x, y, w, h);
  drawFill(g, box, snap(box.w * Math.min(1, Math.max(0, share))), look.fill);
}

// a loss stays in the pale for this long before it drains, so how much went
// is seen; a gain shows its whole length pale at once and fills up to it
const GHOST_HOLD_MS = 280;
const DRAIN_MS = 110;
const FILL_MS = 130;
const BEAT_MS = 1150;

// a heart's two beats a turn, 0..1
function beat(ms: number): number {
  const t = ms % BEAT_MS;
  const hit = (at: number, wide: number): number => Math.max(0, 1 - Math.abs(t - at) / wide);
  return Math.max(hit(110, 110), 0.7 * hit(330, 130));
}

/** One gauge's fill in its groove: where the fill is now, and what it is on its way from or to. */
export class Gauge {
  private readonly box: Groove;
  private readonly look: GaugeLook;
  // cells of a bar that is full
  private readonly all: number;
  // shares of the bar, 0..1: the value, the fill drawn, the pale of a loss
  private target = 0;
  private fill = 0;
  private ghost = 0;
  private hold = 0;
  private low = false;
  private clock = 0;
  private lit = 0;
  private dirty = true;

  constructor(box: Groove, look: GaugeLook) {
    this.box = box;
    this.look = look;
    this.all = box.w / ART_PX;
  }

  /** The value's share of the bar now; `jump` puts it there with nothing trailing. */
  set(share: number, jump = false, low = false): void {
    if (low !== this.low) {
      this.low = low;
      this.clock = 0;
      this.dirty = true;
    }
    if (jump) {
      if (share === this.fill && share === this.target && this.ghost <= share) return;
      this.target = this.fill = this.ghost = share;
      this.dirty = true;
      return;
    }
    if (share === this.target) return;
    this.dirty = true;
    this.target = share;
    if (share < this.fill) {
      this.ghost = Math.max(this.ghost, this.fill);
      this.fill = share;
      this.hold = GHOST_HOLD_MS;
    } else this.lit = 1;
  }

  /** The fill's end lit up, as while EXP runs in (its owner moves the fill itself, by jumps). */
  light(): void {
    this.lit = 1;
    this.dirty = true;
  }

  /** Where the fill ends on the screen. */
  endX(): number {
    return this.box.x + this.cells(this.fill) * ART_PX;
  }

  /** A frame on; whether it wants drawing again. */
  step(dt: number): boolean {
    if (this.fill < this.target) {
      this.fill += (this.target - this.fill) * (1 - Math.exp(-dt / FILL_MS));
      if (this.target - this.fill < 0.5 / this.all) this.fill = this.target;
      this.dirty = true;
    }
    if (this.ghost > this.fill) {
      this.hold -= dt;
      if (this.hold <= 0) {
        this.ghost += (this.fill - this.ghost) * (1 - Math.exp(-dt / DRAIN_MS));
        if (this.ghost - this.fill < 0.5 / this.all) this.ghost = this.fill;
        this.dirty = true;
      }
    }
    if (this.lit > 0 && this.fill === this.target) {
      this.lit = Math.max(0, this.lit - dt / 260);
      this.dirty = true;
    }
    if (this.low && this.look.low && !calm()) {
      this.clock += dt;
      this.dirty = true;
    }
    const was = this.dirty;
    this.dirty = false;
    return was;
  }

  // whole cells for a share, never at odds with the figures (StatusHud barShare)
  private cells(share: number): number {
    if (share <= 0) return 0;
    if (share >= 1) return this.all;
    return Math.min(this.all - 1, Math.max(1, Math.round(share * this.all)));
  }

  draw(g: Phaser.GameObjects.Graphics): void {
    const { x, y, w, h } = this.box;
    const fill = this.cells(this.fill) * ART_PX;
    const pale = this.cells(Math.max(this.ghost, this.target)) * ART_PX;
    const low = this.low ? this.look.low : undefined;
    const tones = low ?? this.look.fill;
    const light = tones[0];
    if (pale > fill) {
      if (this.target > this.fill) g.fillStyle(light, 0.5);
      else g.fillStyle(this.look.ghost, 0.9);
      g.fillRect(x + fill, y, pale - fill, h);
    }
    drawFill(g, this.box, fill, tones);
    if (this.lit > 0 && fill > 0) {
      // the running end: a white cell and light either side of it
      const a = this.lit * (soft() ? 0.45 : 1);
      const end = x + fill - ART_PX;
      g.fillStyle(0xffffff, a).fillRect(end, y, ART_PX, h);
      g.fillStyle(0xffffff, 0.45 * a).fillRect(Math.max(x, end - 4 * ART_PX), y, Math.min(4 * ART_PX, end - x), h);
      g.fillStyle(light, 0.5 * a).fillRect(end - ART_PX, y - 2 * ART_PX, 3 * ART_PX, ART_PX);
      g.fillStyle(light, 0.5 * a).fillRect(end - ART_PX, y + h + ART_PX, 3 * ART_PX, ART_PX);
    }
    if (low) {
      const b = calm() ? 0.5 : beat(this.clock) * (soft() ? 0.5 : 1);
      if (fill > 0) g.fillStyle(0xffffff, 0.35 * b).fillRect(x, y, fill, h);
      // round the groove, a cell out from its edge
      const [l, t, r, f] = [x - 2 * ART_PX, y - 2 * ART_PX, x + w + ART_PX, y + h + ART_PX];
      g.fillStyle(0xef4444, 0.25 + 0.65 * b);
      g.fillRect(l + ART_PX, t, r - l - ART_PX, ART_PX).fillRect(l + ART_PX, f, r - l - ART_PX, ART_PX);
      g.fillRect(l, t + ART_PX, ART_PX, f - t - ART_PX).fillRect(r, t + ART_PX, ART_PX, f - t - ART_PX);
    }
  }
}

// ---- the sheets ----

// a four-point star of arm `r`, its heart white
function star(p: Pad, x: number, y: number, r: number, color: number, a: number): void {
  for (let i = -r; i <= r; i++) {
    const fade = a * (1 - (Math.abs(i) / (r + 1)) * 0.7);
    p.px(x + i, y, color, fade);
    if (i) p.px(x, y + i, color, fade);
  }
  if (r > 0) p.px(x, y, 0xffffff, a);
}

/** A glint: a star that opens and shuts. */
export const HUD_SPARK: OwnFx = {
  key: "hud-spark",
  w: 9,
  h: 9,
  ox: 4,
  oy: 4,
  frames: 8,
  ms: 360,
  draw: (p, t) => {
    star(p, 0, 0, Math.round(3.4 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9))), 0xfde68a, 1 - t * 0.5);
  },
};

// A coin tossed in from the right along the empty band under the figures (y
// 34..58), turning, to land on its anchor and wink out there. It keeps off
// the figures: gold on gold, the digits it went in under could not be read
// for the half second they counted.
const COIN_TURN = [3, 3, 2, 1, 2, 3];
const COIN_FROM = 15;
const HUD_COIN: OwnFx = {
  key: "hud-coin",
  w: 26,
  h: 13,
  ox: 6,
  oy: 8,
  frames: 16,
  ms: 520,
  draw: (p, t, frame) => {
    const k = clamp01(t / 0.62);
    const x = COIN_FROM * (1 - k);
    // one toss, and a small bounce as it lands
    const y = k < 1 ? 1 - 5 * Math.sin(Math.PI * k) : 1 - 1.4 * Math.sin(Math.PI * clamp01((t - 0.62) / 0.2));
    const a = t < 0.8 ? Math.min(1, 0.35 + t * 5) : 1 - (t - 0.8) / 0.2;
    const wide = k < 1 ? COIN_TURN[frame % COIN_TURN.length] : 3;
    for (let dy = -3; dy <= 3; dy++) {
      const half = Math.abs(dy) === 3 ? Math.min(wide, 1) : Math.abs(dy) === 2 ? Math.min(wide, 2) : wide;
      for (let dx = -half; dx <= half; dx++) {
        const edge = Math.abs(dx) === half || Math.abs(dy) === 3;
        p.px(x + dx, y + dy, edge ? 0x9a5b08 : dx + dy < -1 ? 0xfffbeb : dx + dy > 1 ? 0xeaa612 : 0xfde047, a);
      }
    }
    if (wide > 1) p.px(x, y, 0xb06a0c, a);
    if (t > 0.6) {
      const w = (t - 0.6) / 0.4;
      star(p, -3, -3, w < 0.5 ? 2 : 1, 0xfde68a, 1 - w);
      star(p, 3, 0, w < 0.4 ? 0 : 1, 0xfde68a, 1 - w);
    }
  },
};

// A level gained, round "LV 30" (five glyphs, 40 x 8 cells, its middle the
// anchor): two frames of gold thrown out from the words' box, sparks past
// them and motes rising. Nothing is drawn on the words' own ground, gold as
// they are.
const LV_HALF_W = 21;
const LV_HALF_H = 6;
const HUD_LEVEL: OwnFx = {
  key: "hud-level",
  w: 84,
  h: 44,
  ox: 42,
  oy: 13,
  frames: 24,
  ms: 960,
  draw: (p, t) => {
    const box = (grow: number, color: number, a: number): void => {
      const [w, h] = [LV_HALF_W + grow, LV_HALF_H + grow * 0.65];
      for (let x = -w + 1; x < w; x++) {
        p.px(x, -h, color, a);
        p.px(x, h, color, a);
      }
      for (let y = -h + 1; y < h; y++) {
        p.px(-w, y, color, a);
        p.px(w, y, color, a);
      }
    };
    for (const [delay, reach] of [
      [0, 12],
      [0.14, 8],
    ]) {
      const k = clamp01((t - delay) / 0.62);
      if (t < delay || k >= 1) continue;
      const grow = reach * easeOut(k);
      box(grow, rampAt(GOLD, 0.95 - k * 0.8), 1 - k);
      if (k < 0.5) box(Math.max(0, grow - 1), GOLD[2], 0.5 * (1 - 2 * k));
    }
    for (let i = 0; i < 18; i++) {
      const k = clamp01((t - dice(i, 3) * 0.12) / (0.55 + 0.4 * dice(i, 2)));
      if (k <= 0 || k >= 1) continue;
      const turn = ((i + 0.5 * dice(i)) / 18) * Math.PI * 2;
      const far = 3 + (8 + 7 * dice(i, 1)) * easeOut(k);
      const x = Math.cos(turn) * (LV_HALF_W + far * 0.9);
      const y = Math.sin(turn) * (LV_HALF_H + far * 0.7) + 3 * k * k;
      star(p, x, y, i % 3 === 0 && k < 0.6 ? 2 : k < 0.75 ? 1 : 0, rampAt(GOLD, 0.95 - 0.5 * k), 1 - k * k);
    }
    for (let i = 0; i < 12; i++) {
      const k = clamp01((t - 0.1 - 0.35 * dice(i, 5)) / 0.5);
      if (k <= 0 || k >= 1) continue;
      const x = (i / 11 - 0.5) * 2 * (LV_HALF_W + 4);
      const y = LV_HALF_H + 10 - 18 * k;
      p.px(x, y, GOLD[4], 1 - k);
      p.px(x, y + 1, GOLD[3], 0.7 * (1 - k));
      p.px(x, y + 2, GOLD[2], 0.4 * (1 - k));
    }
    for (let y = -LV_HALF_H + 1; y < LV_HALF_H; y++) for (let x = -LV_HALF_W + 1; x < LV_HALF_W; x++) p.erase(x, y);
  },
};

// ---- one HUD's plays ----

const FX_DEPTH = 110.6;
const COINS = 6;
// a coin is 14px wide
const COIN_PITCH = 16;
const SPARKS = 10;

/** The plays of one scene's HUD. */
export class HudFx {
  /** what is drawn live: the glints under a line, the stats' arrows */
  readonly live: LiveCells;
  private readonly coins: FxPool;
  private readonly sparks: FxPool;
  private readonly bursts: FxPool;
  private waiting: { in: number; run: () => void }[] = [];
  private nth = 0;

  constructor(scene: Phaser.Scene) {
    this.live = new LiveCells(scene, FX_DEPTH);
    const how = { depth: FX_DEPTH, fixed: true };
    this.coins = new FxPool(scene, HUD_COIN, COINS, how);
    this.sparks = new FxPool(scene, HUD_SPARK, SPARKS, how);
    this.bursts = new FxPool(scene, HUD_LEVEL, 2, how);
    warmOwn(scene, HUD_SPARK, HUD_COIN, HUD_LEVEL);
  }

  step(dt: number): void {
    this.live.step(dt);
    if (this.waiting.length === 0) return;
    const due = this.waiting.filter((w) => {
      w.in -= dt;
      return w.in <= 0;
    });
    this.waiting = this.waiting.filter((w) => w.in > 0);
    for (const w of due) w.run();
  }

  /** `gain` gold, tossed in from `x` on along the band whose middle is `y`: a coin or a row of them, by how much. */
  gold(gain: number, x: number, y: number): void {
    if (calm()) return;
    const n = Math.min(COINS, 1 + Math.floor(Math.log2(Math.max(1, gain / 8))));
    for (let i = 0; i < n; i++) {
      const at = snap(x + (i + 0.5) * COIN_PITCH) + 1;
      this.waiting.push({ in: i * 70, run: () => this.coins.play(at, snap(y) + 1) });
    }
  }

  /** A star on (x, y), give or take `spread`. */
  spark(x: number, y: number, spread = 0): void {
    if (calm()) return;
    const i = this.nth++;
    this.sparks.play(snap(x + (dice(i) - 0.5) * 2 * spread) + 1, snap(y + (dice(i, 1) - 0.5) * 2 * spread) + 1);
  }

  /** A level gained, its words' middle on (x, y). */
  level(x: number, y: number): void {
    if (calm()) return;
    this.bursts.play(snap(x) + 1, snap(y) + 1)?.setAlpha(soft() ? 0.5 : 1);
  }

  /** A line that has just changed: light runs under it, `color` left behind and fading. */
  glint(key: string, x: number, w: number, y: number, color: number): void {
    const still = calm();
    this.live.play(
      still ? 500 : 720,
      (g, t) => {
        const run = still ? 1 : easeOut(clamp01(t / 0.5));
        const end = snap(w * run);
        g.fillStyle(color, 0.85 * (1 - t) * (soft() ? 0.7 : 1)).fillRect(x, y, end, ART_PX);
        if (run < 1) g.fillStyle(0xffffff, soft() ? 0.5 : 0.95).fillRect(x + Math.max(0, end - 8), y, Math.min(8, end), ART_PX);
      },
      key,
    );
  }

  /** A stat gone up (green) or down (red): an arrow by its figure for a while, its 10px in the glyph's gap after it. */
  arrow(key: string, x: number, y: number, up: boolean): void {
    const still = calm();
    this.live.play(
      1900,
      (g, t) => {
        const step = still ? 0 : (up ? -1 : 1) * ART_PX * Math.round(1.5 * Math.sin(Math.min(1, t * 1.6) * Math.PI * 4) ** 2);
        const a = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25;
        const top = y + 4 + step;
        for (let row = 0; row < 3; row++) {
          const half = up ? row : 2 - row;
          g.fillStyle(up ? 0x4ade80 : 0xf87171, a).fillRect(x + (2 - half) * ART_PX, top + row * ART_PX, (half * 2 + 1) * ART_PX, ART_PX);
        }
        if (up) g.fillStyle(0x4ade80, a * 0.6).fillRect(x + 1 * ART_PX, top + 3 * ART_PX, 3 * ART_PX, ART_PX);
        else g.fillStyle(0xf87171, a * 0.6).fillRect(x + 1 * ART_PX, top - ART_PX, 3 * ART_PX, ART_PX);
      },
      key,
    );
  }

  /** Whatever is going, gone: the HUD is hidden. */
  clear(): void {
    this.waiting = [];
    this.live.clear();
  }
}
