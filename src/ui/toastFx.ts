import type Phaser from "phaser";
import { GAME_WIDTH } from "../config";
import { dice } from "../fxPad";
import { calm, soft } from "./fxKit";
import { easeOut, snap } from "./hudFx";

// What a toast (pixelart.ts showToast) stands on, by what it says: an
// achievement on a ribbon that unrolls, news on a dark plate that opens, a
// save by a tick, a setting by a pair of brackets. The words are the toast's
// own and keep their place, size, colour and time: this is drawn under them
// (depth 199 to their 200) and comes and goes inside their own fades. It
// reaches at most 40px past them, as far as a map tag steps back from a toast
// (sceneCommon's TOAST_TAG_PAD_X), and 8px over and under them, clear of the
// weather caption over a field's line and of what the field holds under it.
//
// pixelart.ts, which nearly everything loads, only knows the slot this is put
// in (setToastLook, main.ts), so a script that reads the art without Phaser
// still can.

type Kind = "trophy" | "gain" | "alarm" | "news" | "saved" | "status";

const CELL = 2;
const PAD_Y = 8;
// the ribbon's body past the words, and its tails past that
const BODY_PAD = 18;
const TAIL = 20;
// a plate's own reach past the words
const PLATE_PAD = 34;
const DEPTH = 199;

// a toast's kind, by its words: what they say is all showToast is told
function kindOf(text: string): Kind {
  if (/^ACHIEVEMENT|^NEW LOOK/.test(text)) return "trophy";
  if (text === "SAVED") return "saved";
  if (/STIRS|EMERGES|SEALS THE|DRIVES YOU|FAILED|^INVALID|^NO SAVE|^STORAGE/.test(text)) return "alarm";
  if (/\+\d|DUG UP|LEVEL UP|^PERK:|^RELIC:|BLESSING|BOUGHT|RECORD|CHECKPOINT|MAP!/.test(text)) return "gain";
  return text.includes("!") ? "news" : "status";
}

// each plate's trim: bright, and its shade
const TRIM: Record<"gain" | "alarm" | "news", readonly [number, number]> = {
  gain: [0xfde047, 0xb7791f],
  alarm: [0xfb7185, 0x9f1239],
  news: [0x7dd3fc, 0x2563a8],
};

type G = Phaser.GameObjects.Graphics;
interface Box {
  l: number;
  r: number;
  t: number;
  b: number;
}

// how far in and out a toast is at `ms`: 0..1 over its own fades
interface Phase {
  ms: number;
  in: number;
  out: number;
}

// a diamond of `half` cells about (x, y)
function diamond(g: G, x: number, y: number, half: number, color: number, a: number): void {
  g.fillStyle(color, a);
  for (let i = -half; i <= half; i++) {
    const w = half - Math.abs(i);
    g.fillRect(x - w * CELL, y + i * CELL, (w * 2 + 1) * CELL, CELL);
  }
}

// a four-point star, `r` cells an arm
function star(g: G, x: number, y: number, r: number, color: number, a: number): void {
  if (r < 0) return;
  g.fillStyle(color, a).fillRect(x - r * CELL, y, (r * 2 + 1) * CELL, CELL);
  for (let i = 1; i <= r; i++) g.fillRect(x, y - i * CELL, CELL, CELL).fillRect(x, y + i * CELL, CELL, CELL);
  g.fillStyle(0xffffff, a).fillRect(x, y, CELL, CELL);
}

const RIBBON = { body: 0x3a1d5e, light: 0x55308a, shade: 0x26123f, tail: 0x23103a, tailLight: 0x33195a, fold: 0x12071f };

// Unrolls from its middle, its tails dropping out last; a band of light goes
// over it once; it rolls up again as the words go.
function ribbon(g: G, box: Box, p: Phase): void {
  const mid = GAME_WIDTH / 2;
  // open past the words before they are half in
  const roll = easeOut(Math.min(1, p.in / 0.7)) * (1 - p.out * p.out);
  const half = snap(((box.r - box.l) / 2 + BODY_PAD) * roll);
  const [t, b] = [box.t - PAD_Y, box.b + PAD_Y];
  const h = b - t;
  if (half < 4) return;
  const tail = snap(TAIL * Math.min(1, Math.max(0, (p.in - 0.6) / 0.4)) * (1 - p.out));
  if (tail > 0) {
    for (const side of [-1, 1]) {
      const edge = mid + side * half;
      const rect = (from: number, w: number, y: number, rh: number): void => {
        g.fillRect(side > 0 ? edge + from : edge - from - w, y, w, rh);
      };
      // behind the body and a little lower, its end cut to a swallow's tail
      for (let y = 0; y < h - 4; y += CELL) {
        const notch = snap(Math.max(0, 10 - Math.abs(y + 1 - (h - 4) / 2)));
        const w = Math.max(0, tail - notch);
        g.fillStyle(y < CELL ? RIBBON.tailLight : RIBBON.tail, 1);
        rect(-6, w + 6, t + 6 + y, CELL);
      }
      g.fillStyle(0xb7791f, 1);
      rect(-6, tail + 2, t + 8, CELL);
      rect(-6, tail + 2, b - 2, CELL);
      // the fold's shadow under the body's end
      for (let i = 0; i < 3; i++) {
        g.fillStyle(RIBBON.fold, 1);
        rect(-6 + i * CELL, CELL, b, (3 - i) * CELL);
      }
    }
  }
  g.fillStyle(RIBBON.body, 1).fillRect(mid - half, t, half * 2, h);
  g.fillStyle(RIBBON.light, 1).fillRect(mid - half, t, half * 2, CELL);
  g.fillStyle(RIBBON.shade, 1).fillRect(mid - half, b - CELL, half * 2, CELL);
  g.fillStyle(0xfbbf24, 1).fillRect(mid - half, t + CELL, half * 2, CELL);
  g.fillStyle(0xd99a16, 1).fillRect(mid - half, b - 2 * CELL, half * 2, CELL);
  // the rolled ends, while it is rolling
  if (roll < 0.98) {
    for (const x of [mid - half - 2, mid + half - 4]) {
      g.fillStyle(0x6d43ab, 1).fillRect(x, t - 2, 6, h + 4);
      g.fillStyle(0xfde68a, 1)
        .fillRect(x, t, 6, CELL)
        .fillRect(x, b - CELL, 6, CELL);
    }
  }
  if (p.in < 1 || p.out > 0) return;
  // the light over it, slanted a cell a row, once
  const run = calm() ? 1 : (p.ms - 260) / 620;
  if (run > 0 && run < 1) {
    const at = snap(mid - half - 40 + (half * 2 + 80) * run);
    for (let y = t + 2 * CELL; y < b - 2 * CELL; y += CELL) {
      const x = at - (y - t) / 2;
      for (const [dx, w, a] of [
        [0, 6, 0.16],
        [6, 10, 0.34],
        [16, 6, 0.16],
      ]) {
        const [l, r] = [Math.max(mid - half, snap(x) + dx), Math.min(mid + half, snap(x) + dx + w)];
        if (r > l) g.fillStyle(0xe9d5ff, a * (soft() ? 0.5 : 1)).fillRect(l, y, r - l, CELL);
      }
    }
  }
  // a star at each end of the words, opening and shutting by turns
  const y = snap((t + b) / 2) - CELL;
  const turn = calm() ? 0.5 : (p.ms % 900) / 900;
  const size = (at: number): number => Math.round(2.4 * Math.max(0, Math.sin(Math.PI * 2 * at)));
  star(g, snap(mid - half + 8), y, calm() ? 1 : size(turn), 0xfde68a, 1);
  star(g, snap(mid + half - 10), y, calm() ? 1 : size((turn + 0.5) % 1), 0xfde68a, 1);
  // gold dust off it as it lands
  if (calm()) return;
  for (let i = 0; i < 22; i++) {
    const k = (p.ms - 200 - 260 * dice(i, 2)) / (520 + 380 * dice(i, 3));
    if (k <= 0 || k >= 1) continue;
    const x = mid + (dice(i) - 0.5) * 2 * (half + TAIL);
    const up = i % 2 === 0;
    const drop = up ? -14 * k * (1.6 - k) : 26 * k * k + 4 * k;
    const from = up ? t : b;
    g.fillStyle(i % 3 ? 0xfbbf24 : 0xfffbeb, (1 - k) * (soft() ? 0.5 : 0.95)).fillRect(snap(x), snap(from + drop), CELL, CELL);
  }
}

// A line drawn out from the middle, that opens into a dark plate with
// see-through ends; it shuts to the line again as the words go.
function plate(g: G, box: Box, p: Phase, kind: "gain" | "alarm" | "news"): void {
  const mid = GAME_WIDTH / 2;
  const [bright, shade] = TRIM[kind];
  const wide = easeOut(Math.min(1, p.in / 0.6)) * (1 - 0.6 * p.out);
  const open = Math.max(0, Math.min(1, (p.in - 0.35) / 0.65)) * (1 - p.out);
  const half = snap(((box.r - box.l) / 2 + PLATE_PAD) * wide);
  const cy = snap((box.t + box.b) / 2);
  const tall = Math.max(CELL, snap(((box.b - box.t) / 2 + PAD_Y - 2) * open));
  if (half < 4) return;
  const [t, b] = [cy - tall, cy + tall];
  // the ground, its last cells fading out in three steps
  const steps: [number, number][] = [
    [0, 0.3],
    [8, 0.55],
    [16, 0.8],
  ];
  steps.forEach(([inset, a], i) => {
    const w = i < 2 ? 8 : half * 2 - 32;
    if (w <= 0) return;
    g.fillStyle(0x0b0b2b, a * Math.min(1, open * 1.5));
    g.fillRect(mid - half + inset, t, w, b - t);
    if (i < 2) g.fillRect(mid + half - inset - 8, t, w, b - t);
  });
  const pulse = kind === "alarm" && !calm() ? 0.7 + 0.3 * Math.sin(p.ms / 110) * (soft() ? 0.4 : 1) : 1;
  const line = Math.max(0, half - 12);
  g.fillStyle(bright, pulse).fillRect(mid - line, t - CELL, line * 2, CELL);
  g.fillStyle(shade, 1).fillRect(mid - line, b, line * 2, CELL);
  for (const [dx, a] of [
    [0, 0.55],
    [6, 0.25],
  ]) {
    g.fillStyle(bright, a * pulse);
    g.fillRect(mid - line - 6 - dx, t - CELL, 6, CELL).fillRect(mid + line + dx, t - CELL, 6, CELL);
    g.fillStyle(shade, a);
    g.fillRect(mid - line - 6 - dx, b, 6, CELL).fillRect(mid + line + dx, b, 6, CELL);
  }
  if (open < 1 && p.out === 0) return;
  // a bead of light once round: along the top to the right, back under
  if (!calm() && p.out === 0) {
    const run = (p.ms - 240) / 700;
    if (run > 0 && run < 1) {
      const at = snap(-line + (line * 2 - 14) * run);
      g.fillStyle(0xffffff, soft() ? 0.5 : 0.95);
      g.fillRect(mid + at, t - CELL, 14, CELL).fillRect(mid - at - 14, b, 14, CELL);
    }
  }
  // a stud at either end of the words, breathing
  const s = !calm() && p.ms % 800 < 400 ? 2 : 1;
  for (const x of [box.l - 16, box.r + 14]) {
    diamond(g, snap(x), cy - CELL, s + 1, shade, 1 - p.out);
    diamond(g, snap(x), cy - CELL, s, bright, 1 - p.out);
  }
}

// SAVED: a tick drawn left of the word, a stroke at a time, and a ring let
// go as it closes.
const TICK: readonly (readonly [number, number])[] = [
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 5],
  [4, 4],
  [5, 3],
  [6, 2],
  [7, 1],
  [8, 0],
];
function tick(g: G, box: Box, p: Phase): void {
  const a = 1 - p.out;
  const x = snap(box.l - 30);
  const y = snap((box.t + box.b) / 2) - 8;
  const n = calm() ? TICK.length : Math.min(TICK.length, Math.floor(p.ms / 26));
  const ink = (color: number, dx: number, dy: number, w: number, h: number): void => {
    g.fillStyle(color, a);
    for (const [cx, cy] of TICK.slice(0, n)) g.fillRect(x + cx * CELL + dx, y + cy * CELL + dy, w, h);
  };
  ink(0x1a1028, -2, -2, 6, 8);
  ink(0x4ade80, 0, 0, CELL, 4);
  ink(0xd1fae5, 0, 0, CELL, CELL);
  const k = (p.ms - 240) / 320;
  if (calm() || k <= 0 || k >= 1) return;
  for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * Math.PI * 2 + 0.4;
    const far = 10 + 12 * easeOut(k);
    g.fillStyle(0xa7f3d0, (1 - k) * (soft() ? 0.5 : 0.9));
    g.fillRect(snap(x + 8 + Math.cos(turn) * far), snap(y + 6 + Math.sin(turn) * far), CELL, CELL);
  }
}

// SOUND: OFF and its like: a bracket slides in to each side of the words.
function brackets(g: G, box: Box, p: Phase): void {
  const off = snap(14 + 12 * (1 - easeOut(p.in)) + 8 * p.out);
  const a = Math.min(p.in, 1 - p.out);
  const [t, b] = [box.t - 2, box.b + 2];
  for (const [x, dir] of [
    [box.l - off, 1],
    [box.r + off - CELL, -1],
  ]) {
    const arm = dir > 0 ? x : x - 4;
    g.fillStyle(0x1a1028, a)
      .fillRect(x - 2, t - 2, 6, b - t + 4)
      .fillRect(arm - 2, t - 2, 10, 6)
      .fillRect(arm - 2, b - 4, 10, 6);
    g.fillStyle(0x8ecbff, a)
      .fillRect(x, t, CELL, b - t)
      .fillRect(arm, t, 6, CELL)
      .fillRect(arm, b - CELL, 6, CELL);
  }
}

/** What a toast is drawn on, for one scene's toast line. */
export class ToastLook {
  private readonly scene: Phaser.Scene;
  private readonly g: G;
  // how long the toast up has been up: a tween of its own, so it keeps the
  // time the words' fades do (a scene's delta runs apart from the tweens')
  private ms = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH).setVisible(false);
  }

  /** `text` goes up in (x, y, w, h) on the screen, over `fade` ms in, `hold` at full and `fade` out. */
  show(text: string, x: number, y: number, w: number, h: number, fade: number, hold: number): void {
    this.hide();
    const kind = kindOf(text);
    const box: Box = { l: x, r: x + w, t: y, b: y + h };
    const up = fade * 2 + hold;
    this.ms = 0;
    this.g.setVisible(true);
    this.scene.tweens.add({
      targets: this,
      ms: up,
      duration: up,
      onUpdate: () => {
        const phase: Phase = {
          ms: this.ms,
          in: Math.min(1, this.ms / fade),
          out: Math.min(1, Math.max(0, (this.ms - up + fade) / fade)),
        };
        this.g.clear();
        if (kind === "trophy") ribbon(this.g, box, phase);
        else if (kind === "saved") tick(this.g, box, phase);
        else if (kind === "status") brackets(this.g, box, phase);
        else plate(this.g, box, phase, kind);
      },
      onComplete: () => this.g.clear().setVisible(false),
    });
  }

  /** Taken down at once, as a panel opening takes the toast. */
  hide(): void {
    this.scene.tweens.killTweensOf(this);
    this.g.clear().setVisible(false);
  }
}
